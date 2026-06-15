using System.Globalization;
using FarnaBooking.Application.Appointments.Dtos;
using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Application.Slots.Services;
using FarnaBooking.Domain.Entities;
using FarnaBooking.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace FarnaBooking.Application.Appointments.Services;

public class AppointmentService : IAppointmentService
{
    private readonly IAppDbContext _db;
    private readonly ISlotService _slots;
    private readonly ISmsService _sms;
    private readonly ILogger<AppointmentService> _logger;

    public AppointmentService(
        IAppDbContext db,
        ISlotService slots,
        ISmsService sms,
        ILogger<AppointmentService> logger)
    {
        _db = db;
        _slots = slots;
        _sms = sms;
        _logger = logger;
    }

    public async Task<AppointmentResponse> CreateAsync(
        CreateAppointmentRequest request, CreatedBy createdBy, CancellationToken ct = default)
    {
        // 1. Базовая проверка даты
        if (!_slots.IsDateSelectable(request.SlotDate))
            throw new BadRequestException("Selected date is not available");

        // 2. Врач существует и активен
        var doctor = await _db.Doctors.FirstOrDefaultAsync(d => d.Id == request.DoctorId, ct);
        if (doctor is null || !doctor.IsActive)
            throw new NotFoundException("Doctor not found");

        // 3. Проверка что слот свободен ПРЯМО СЕЙЧАС
        var slots = await _slots.GetSlotsAsync(request.DoctorId, request.SlotDate, ct);
        var slot = slots.FirstOrDefault(s => s.Time == request.SlotTime);
        if (slot is null)
            throw new BadRequestException("Slot is outside working hours");
        if (slot.Status != SlotStatus.Free)
            throw new ConflictException("Slot is no longer available");

        // 4. Создание. Возможна гонка → ловим unique constraint violation
        var appointment = new Appointment
        {
            DoctorId = request.DoctorId,
            ServiceId = request.ServiceId,
            ClientName = request.ClientName.Trim(),
            ClientPhone = request.ClientPhone.Trim(),
            ClientGender = request.ClientGender,
            SlotDate = request.SlotDate,
            SlotTime = request.SlotTime,
            CreatedBy = createdBy,
            Status = AppointmentStatus.Active
        };

        _db.Appointments.Add(appointment);
        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            throw new ConflictException("Slot is no longer available");
        }

        // 5. Догружаем нужные данные для ответа и SMS
        var service = request.ServiceId.HasValue
            ? await _db.Services.FirstOrDefaultAsync(s => s.Id == request.ServiceId, ct)
            : null;

        // 6. SMS-уведомления (best-effort: ошибки не падают)
        var variables = new Dictionary<string, string>
        {
            ["doctor"] = doctor.FullName,
            ["date"] = FormatDateHuman(request.SlotDate),
            ["time"] = request.SlotTime,
            ["client_name"] = appointment.ClientName
        };

        var clientSmsSent = await _sms.SendAsync("booking_confirmed", appointment.ClientPhone, variables, ct);
        if (clientSmsSent)
        {
            appointment.SmsSent = true;
            await _db.SaveChangesAsync(ct);
        }

        if (!string.IsNullOrWhiteSpace(doctor.Phone))
        {
            await _sms.SendAsync("doctor_new", doctor.Phone, variables, ct);
        }

        var consultantPhones = await _db.Users
            .Where(u => u.Role == Role.Consultant && u.Phone != null)
            .Select(u => u.Phone!)
            .ToListAsync(ct);

        foreach (var phone in consultantPhones)
        {
            // Не блокируем основной поток ошибками SMS
            try { await _sms.SendAsync("consultant_new", phone, variables, ct); }
            catch (Exception ex) { _logger.LogWarning(ex, "Failed to send consultant SMS to {Phone}", phone); }
        }

        return MapToResponse(appointment, doctor, service);
    }

    public async Task<AppointmentResponse> CancelAsync(int id, string? reason, CancellationToken ct = default)
    {
        var appt = await _db.Appointments
            .Include(a => a.Doctor)
            .Include(a => a.Service)
            .FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw new NotFoundException("Appointment not found");

        if (appt.Status == AppointmentStatus.Cancelled)
            return MapToResponse(appt, appt.Doctor, appt.Service);

        if (!string.IsNullOrWhiteSpace(reason))
            _logger.LogInformation("Appointment {Id} cancelled. Reason: {Reason}", id, reason);

        appt.Status = AppointmentStatus.Cancelled;
        await _db.SaveChangesAsync(ct);

        await _sms.SendAsync("cancelled", appt.ClientPhone, new Dictionary<string, string>
        {
            ["doctor"] = appt.Doctor.FullName,
            ["date"] = FormatDateHuman(appt.SlotDate)
        }, ct);

        return MapToResponse(appt, appt.Doctor, appt.Service);
    }

    public async Task<AppointmentResponse> RescheduleAsync(int id, RescheduleRequest request, CancellationToken ct = default)
    {
        var appt = await _db.Appointments
            .Include(a => a.Doctor)
            .Include(a => a.Service)
            .FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw new NotFoundException("Appointment not found");

        var doctorId = request.DoctorId ?? appt.DoctorId;
        var slotDate = request.SlotDate ?? appt.SlotDate;
        var slotTime = request.SlotTime ?? appt.SlotTime;

        if (!_slots.IsDateSelectable(slotDate))
            throw new BadRequestException("Selected date is not available");

        // Проверяем слот: если тот же — можно, иначе должен быть FREE
        var slots = await _slots.GetSlotsAsync(doctorId, slotDate, ct);
        var slot = slots.FirstOrDefault(s => s.Time == slotTime);
        var sameSlot = doctorId == appt.DoctorId && slotDate == appt.SlotDate && slotTime == appt.SlotTime;
        if (slot is null)
            throw new BadRequestException("Slot is outside working hours");
        if (!sameSlot && slot.Status != SlotStatus.Free)
            throw new ConflictException("Target slot is not available");

        var newDoctor = await _db.Doctors.FirstOrDefaultAsync(d => d.Id == doctorId, ct)
            ?? throw new NotFoundException("Doctor not found");

        appt.DoctorId = doctorId;
        appt.SlotDate = slotDate;
        appt.SlotTime = slotTime;
        appt.ReminderSent = false;

        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException ex) when (IsUniqueViolation(ex))
        {
            throw new ConflictException("Target slot is not available");
        }

        await _sms.SendAsync("rescheduled", appt.ClientPhone, new Dictionary<string, string>
        {
            ["doctor"] = newDoctor.FullName,
            ["new_date"] = FormatDateHuman(slotDate),
            ["new_time"] = slotTime
        }, ct);

        // Перезагружаем Doctor для актуального имени
        appt.Doctor = newDoctor;
        return MapToResponse(appt, newDoctor, appt.Service);
    }

    public async Task<AppointmentResponse> CompleteAsync(int id, CancellationToken ct = default)
    {
        var appt = await _db.Appointments
            .Include(a => a.Doctor)
            .Include(a => a.Service)
            .FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw new NotFoundException("Appointment not found");

        if (appt.Status != AppointmentStatus.Active)
            throw new BadRequestException("Can only complete active appointments");

        appt.Status = AppointmentStatus.Completed;
        await _db.SaveChangesAsync(ct);

        return MapToResponse(appt, appt.Doctor, appt.Service);
    }

    public async Task<AppointmentResponse?> GetByIdAsync(int id, CancellationToken ct = default)
    {
        var appt = await _db.Appointments
            .Include(a => a.Doctor)
            .Include(a => a.Service)
            .FirstOrDefaultAsync(a => a.Id == id, ct);

        return appt is null ? null : MapToResponse(appt, appt.Doctor, appt.Service);
    }

    public async Task<List<AppointmentResponse>> ListAsync(AppointmentListFilter filter, CancellationToken ct = default)
    {
        var query = _db.Appointments
            .Include(a => a.Doctor)
            .Include(a => a.Service)
            .AsQueryable();

        if (!string.IsNullOrEmpty(filter.DateFrom))
            query = query.Where(a => string.Compare(a.SlotDate, filter.DateFrom) >= 0);

        if (!string.IsNullOrEmpty(filter.DateTo))
            query = query.Where(a => string.Compare(a.SlotDate, filter.DateTo) <= 0);

        if (filter.DoctorId.HasValue)
            query = query.Where(a => a.DoctorId == filter.DoctorId.Value);

        if (filter.Status.HasValue)
            query = query.Where(a => a.Status == filter.Status.Value);

        if (!string.IsNullOrEmpty(filter.Phone))
            query = query.Where(a => a.ClientPhone.Contains(filter.Phone));

        var list = await query
            .OrderBy(a => a.SlotDate)
            .ThenBy(a => a.SlotTime)
            .Take(500)
            .ToListAsync(ct);

        return list.Select(a => MapToResponse(a, a.Doctor, a.Service)).ToList();
    }

    // ===== Утилиты =====

    private static AppointmentResponse MapToResponse(Appointment a, Doctor doctor, Service? service) => new(
        a.Id,
        a.DoctorId,
        doctor.FullName,
        a.ServiceId,
        service?.NameRu,
        a.ClientName,
        a.ClientPhone,
        a.ClientGender,
        a.SlotDate,
        a.SlotTime,
        a.Status,
        a.CreatedBy,
        a.CreatedAt
    );

    /// <summary>Форматирует "2026-06-15" → "15 июня 2026".</summary>
    private static string FormatDateHuman(string ymd)
    {
        if (!DateTime.TryParseExact(ymd, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var d))
            return ymd;
        return d.ToString("d MMMM yyyy", new CultureInfo("ru-RU"));
    }

    /// <summary>Проверка PostgreSQL unique constraint violation (код 23505).</summary>
    private static bool IsUniqueViolation(DbUpdateException ex)
    {
        // Npgsql выбрасывает PostgresException с SqlState = "23505" при нарушении unique constraint
        if (ex.InnerException is null) return false;
        var inner = ex.InnerException;
        var typeName = inner.GetType().Name;
        if (typeName != "PostgresException") return false;

        // Через reflection достаём SqlState (избегаем прямой зависимости на Npgsql в Application)
        var sqlStateProp = inner.GetType().GetProperty("SqlState");
        var sqlState = sqlStateProp?.GetValue(inner) as string;
        return sqlState == "23505";
    }
}
