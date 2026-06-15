using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FarnaBooking.Application.Stats.Services;

public record DoctorStat(int DoctorId, string DoctorName, int Count);

public record StatsResponse(
    int Today,
    int Week,
    int Month,
    int CancellationRate,
    List<DoctorStat> PerDoctor
);

public interface IStatsService
{
    Task<StatsResponse> GetDashboardAsync(CancellationToken ct = default);
}

public class StatsService : IStatsService
{
    private readonly IAppDbContext _db;
    private readonly IDateTimeProvider _clock;

    public StatsService(IAppDbContext db, IDateTimeProvider clock)
    {
        _db = db;
        _clock = clock;
    }

    public async Task<StatsResponse> GetDashboardAsync(CancellationToken ct = default)
    {
        var todayStr = _clock.DushanbeToday();
        var today = DateOnly.ParseExact(todayStr, "yyyy-MM-dd");

        // Неделя: Пн-Вс
        var daysFromMonday = ((int)today.DayOfWeek + 6) % 7;
        var weekStart = today.AddDays(-daysFromMonday).ToString("yyyy-MM-dd");
        var weekEnd = today.AddDays(-daysFromMonday + 6).ToString("yyyy-MM-dd");

        // Месяц
        var monthStart = new DateOnly(today.Year, today.Month, 1).ToString("yyyy-MM-dd");
        var monthEnd = new DateOnly(today.Year, today.Month,
            DateTime.DaysInMonth(today.Year, today.Month)).ToString("yyyy-MM-dd");

        var todayCount = await _db.Appointments
            .CountAsync(a => a.SlotDate == todayStr && a.Status == AppointmentStatus.Active, ct);

        var weekCount = await _db.Appointments
            .CountAsync(a => string.Compare(a.SlotDate, weekStart) >= 0
                          && string.Compare(a.SlotDate, weekEnd) <= 0
                          && a.Status == AppointmentStatus.Active, ct);

        var monthAll = await _db.Appointments
            .Where(a => string.Compare(a.SlotDate, monthStart) >= 0
                     && string.Compare(a.SlotDate, monthEnd) <= 0)
            .ToListAsync(ct);

        var monthCount = monthAll.Count;
        var cancelled = monthAll.Count(a => a.Status == AppointmentStatus.Cancelled);
        var cancellationRate = monthCount > 0 ? (int)Math.Round((double)cancelled / monthCount * 100) : 0;

        // Группировка по врачам за месяц (активные)
        var perDoctorRaw = monthAll
            .Where(a => a.Status == AppointmentStatus.Active)
            .GroupBy(a => a.DoctorId)
            .Select(g => new { DoctorId = g.Key, Count = g.Count() })
            .ToList();

        var doctorIds = perDoctorRaw.Select(p => p.DoctorId).ToList();
        var doctors = await _db.Doctors
            .Where(d => doctorIds.Contains(d.Id))
            .Select(d => new { d.Id, d.FullName })
            .ToListAsync(ct);
        var doctorMap = doctors.ToDictionary(d => d.Id, d => d.FullName);

        var perDoctor = perDoctorRaw.Select(p => new DoctorStat(
            p.DoctorId,
            doctorMap.GetValueOrDefault(p.DoctorId) ?? $"#{p.DoctorId}",
            p.Count
        )).OrderByDescending(s => s.Count).ToList();

        return new StatsResponse(todayCount, weekCount, monthCount, cancellationRate, perDoctor);
    }
}
