using FarnaBooking.Application.Appointments.Dtos;
using FarnaBooking.Application.Appointments.Services;
using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Application.Slots.Dtos;
using FarnaBooking.Application.Slots.Services;
using FarnaBooking.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FarnaBooking.Api.Controllers;

/// <summary>
/// Кабинет врача: смотрит свои записи, блокирует слоты.
/// </summary>
[ApiController]
[Route("api/v1/doctor")]
[Authorize(Roles = "Doctor")]
public class DoctorController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly ISlotService _slots;
    private readonly IAppointmentService _appointments;
    private readonly ICurrentUser _currentUser;

    public DoctorController(
        IAppDbContext db,
        ISlotService slots,
        IAppointmentService appointments,
        ICurrentUser currentUser)
    {
        _db = db;
        _slots = slots;
        _appointments = appointments;
        _currentUser = currentUser;
    }

    /// <summary>Все слоты врача на дату (FREE / BOOKED / BLOCKED).</summary>
    [HttpGet("slots")]
    public Task<List<SlotDto>> GetSlots([FromQuery] string date, CancellationToken ct)
    {
        var doctorId = _currentUser.DoctorId
            ?? throw new ForbiddenException("Doctor account not linked");
        return _slots.GetSlotsAsync(doctorId, date, ct);
    }

    /// <summary>Записи врача на дату.</summary>
    [HttpGet("appointments")]
    public Task<List<AppointmentResponse>> GetAppointments(
        [FromQuery] string? dateFrom, [FromQuery] string? dateTo, CancellationToken ct)
    {
        var doctorId = _currentUser.DoctorId
            ?? throw new ForbiddenException("Doctor account not linked");
        return _appointments.ListAsync(new AppointmentListFilter(
            DateFrom: dateFrom,
            DateTo: dateTo,
            DoctorId: doctorId
        ), ct);
    }

    /// <summary>Завершить запись (после приёма).</summary>
    [HttpPost("appointments/{id:int}/complete")]
    public async Task<AppointmentResponse> Complete(int id, CancellationToken ct)
    {
        var doctorId = _currentUser.DoctorId
            ?? throw new ForbiddenException("Doctor account not linked");

        // Проверяем, что запись принадлежит этому врачу
        var appt = await _db.Appointments.FirstOrDefaultAsync(a => a.Id == id, ct)
            ?? throw new NotFoundException("Appointment not found");
        if (appt.DoctorId != doctorId)
            throw new ForbiddenException("Not your appointment");

        return await _appointments.CompleteAsync(id, ct);
    }

    /// <summary>Заблокировать слот (врач не работает в это время).</summary>
    [HttpPost("blocked-slots")]
    public async Task<object> BlockSlot([FromBody] BlockSlotRequest request, CancellationToken ct)
    {
        var doctorId = _currentUser.DoctorId
            ?? throw new ForbiddenException("Doctor account not linked");

        // Проверка: нельзя блокировать уже занятый слот
        var slots = await _slots.GetSlotsAsync(doctorId, request.SlotDate, ct);
        var slot = slots.FirstOrDefault(s => s.Time == request.SlotTime);
        if (slot is null)
            throw new BadRequestException("Slot is outside working hours");
        if (slot.Status == Domain.Enums.SlotStatus.Booked)
            throw new ConflictException("Slot is already booked");
        if (slot.Status == Domain.Enums.SlotStatus.Blocked)
            throw new ConflictException("Slot is already blocked");

        var blocked = new BlockedSlot
        {
            DoctorId = doctorId,
            SlotDate = request.SlotDate,
            SlotTime = request.SlotTime,
            BlockedBy = _currentUser.FullName ?? "doctor"
        };
        _db.BlockedSlots.Add(blocked);

        try
        {
            await _db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            throw new ConflictException("Slot is already blocked");
        }

        return new { id = blocked.Id };
    }

    /// <summary>Разблокировать слот.</summary>
    [HttpDelete("blocked-slots/{id:int}")]
    public async Task<object> UnblockSlot(int id, CancellationToken ct)
    {
        var doctorId = _currentUser.DoctorId
            ?? throw new ForbiddenException("Doctor account not linked");

        var blocked = await _db.BlockedSlots.FirstOrDefaultAsync(b => b.Id == id, ct)
            ?? throw new NotFoundException("Blocked slot not found");
        if (blocked.DoctorId != doctorId)
            throw new ForbiddenException("Not your blocked slot");

        _db.BlockedSlots.Remove(blocked);
        await _db.SaveChangesAsync(ct);
        return new { deleted = true };
    }
}

public record BlockSlotRequest(string SlotDate, string SlotTime);
