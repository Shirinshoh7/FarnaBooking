using System.Globalization;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Application.Common.Services;
using FarnaBooking.Application.Slots.Dtos;
using FarnaBooking.Domain.Entities;
using FarnaBooking.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FarnaBooking.Application.Slots.Services;

/// <summary>
/// Логика слотов: генерация по рабочим часам, проверка занятости/блокировок,
/// фильтрация прошедших слотов по часовому поясу Душанбе.
/// </summary>
public class SlotService : ISlotService
{
    private readonly IAppDbContext _db;
    private readonly IConfigService _config;
    private readonly IDateTimeProvider _clock;

    public SlotService(IAppDbContext db, IConfigService config, IDateTimeProvider clock)
    {
        _db = db;
        _config = config;
        _clock = clock;
    }

    public async Task<List<SlotDto>> GetSlotsAsync(int doctorId, string date, CancellationToken ct = default)
    {
        var doctor = await _db.Doctors.FirstOrDefaultAsync(d => d.Id == doctorId, ct);
        if (doctor is null) return new List<SlotDto>();

        // 1. Определяем день недели и берём рабочие часы на этот день
        var parsedDate = DateTime.ParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture);
        var dayHours = doctor.WorkingHours.GetForDay(parsedDate.DayOfWeek);
        if (dayHours is null) return new List<SlotDto>();

        // 2. Генерируем все слоты дня из рабочих часов и длительности
        var duration = await _config.GetSlotDurationAsync(ct);
        var allTimes = GenerateDaySlots(dayHours.Open, dayHours.Close, duration);
        if (allTimes.Count == 0) return new List<SlotDto>();

        // 3. Загружаем занятые и заблокированные слоты на эту дату (один запрос на каждое)
        var bookedTimes = await _db.Appointments
            .Where(a => a.DoctorId == doctorId && a.SlotDate == date && a.Status == AppointmentStatus.Active)
            .Select(a => a.SlotTime)
            .ToListAsync(ct);
        var bookedSet = bookedTimes.ToHashSet();

        var blocked = await _db.BlockedSlots
            .Where(b => b.DoctorId == doctorId && b.SlotDate == date)
            .Select(b => new { b.SlotTime, b.Id })
            .ToListAsync(ct);
        var blockedMap = blocked.ToDictionary(b => b.SlotTime, b => b.Id);

        // 4. Маппим каждый слот в статус
        return allTimes.Select(time =>
        {
            if (bookedSet.Contains(time))
                return new SlotDto(time, SlotStatus.Booked, null);
            if (blockedMap.TryGetValue(time, out var blockedId))
                return new SlotDto(time, SlotStatus.Blocked, blockedId);
            return new SlotDto(time, SlotStatus.Free, null);
        }).ToList();
    }

    public async Task<List<string>> GetFreeSlotsAsync(int doctorId, string date, CancellationToken ct = default)
    {
        if (!IsDateSelectable(date)) return new List<string>();

        var slots = await GetSlotsAsync(doctorId, date, ct);
        var free = slots.Where(s => s.Status == SlotStatus.Free).Select(s => s.Time).ToList();

        // Если это сегодня — отфильтровать прошедшие по времени слоты
        if (date == _clock.DushanbeToday())
        {
            var nowMinutes = _clock.DushanbeMinutesOfDay();
            free = free.Where(t => ToMinutes(t) > nowMinutes).ToList();
        }
        return free;
    }

    public bool IsDateSelectable(string date)
    {
        if (!System.Text.RegularExpressions.Regex.IsMatch(date, @"^\d{4}-\d{2}-\d{2}$")) return false;

        var todayStr = _clock.DushanbeToday();
        if (string.CompareOrdinal(date, todayStr) < 0) return false;

        var parsed = DateTime.ParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture);
        if (parsed.DayOfWeek == DayOfWeek.Sunday) return false;

        return true;
    }

    public List<string> GenerateDaySlots(string? open, string? close, int durationMinutes)
    {
        var result = new List<string>();
        if (open is null || close is null) return result;

        var start = ToMinutes(open);
        var end = ToMinutes(close);

        for (var t = start; t + durationMinutes <= end; t += durationMinutes)
        {
            result.Add(ToHhMm(t));
        }
        return result;
    }

    private static int ToMinutes(string hhmm)
    {
        var parts = hhmm.Split(':');
        return int.Parse(parts[0]) * 60 + int.Parse(parts[1]);
    }

    private static string ToHhMm(int minutes)
    {
        var h = minutes / 60;
        var m = minutes % 60;
        return $"{h:D2}:{m:D2}";
    }
}
