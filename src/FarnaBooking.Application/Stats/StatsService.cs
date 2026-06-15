using System.Globalization;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Enums;
using Microsoft.EntityFrameworkCore;

namespace FarnaBooking.Application.Stats;

public record PerDoctorStats(int DoctorId, string DoctorName, int Count);

public record StatsResponse(
    int Today,
    int Week,
    int Month,
    int CancellationRate,
    List<PerDoctorStats> PerDoctor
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
        // Все даты — по часовому поясу Душанбе, в формате YYYY-MM-DD как строка
        var todayStr = _clock.DushanbeToday();
        var today = DateTime.ParseExact(todayStr, "yyyy-MM-dd", CultureInfo.InvariantCulture);

        // Понедельник = начало недели
        var weekStart = today.AddDays(-(int)(today.DayOfWeek == DayOfWeek.Sunday ? 6 : (int)today.DayOfWeek - 1));
        var weekEnd = weekStart.AddDays(6);

        var monthStart = new DateTime(today.Year, today.Month, 1);
        var monthEnd = monthStart.AddMonths(1).AddDays(-1);

        var weekStartStr = weekStart.ToString("yyyy-MM-dd");
        var weekEndStr = weekEnd.ToString("yyyy-MM-dd");
        var monthStartStr = monthStart.ToString("yyyy-MM-dd");
        var monthEndStr = monthEnd.ToString("yyyy-MM-dd");

        // Параллельные запросы — быстрее
        var todayCountTask = _db.Appointments
            .CountAsync(a => a.SlotDate == todayStr && a.Status == AppointmentStatus.Active, ct);

        var weekCountTask = _db.Appointments
            .CountAsync(a => string.Compare(a.SlotDate, weekStartStr) >= 0
                && string.Compare(a.SlotDate, weekEndStr) <= 0
                && a.Status == AppointmentStatus.Active, ct);

        var monthTotalTask = _db.Appointments
            .CountAsync(a => string.Compare(a.SlotDate, monthStartStr) >= 0
                && string.Compare(a.SlotDate, monthEndStr) <= 0, ct);

        var monthCancelledTask = _db.Appointments
            .CountAsync(a => string.Compare(a.SlotDate, monthStartStr) >= 0
                && string.Compare(a.SlotDate, monthEndStr) <= 0
                && a.Status == AppointmentStatus.Cancelled, ct);

        var perDoctorTask = _db.Appointments
            .Where(a => string.Compare(a.SlotDate, monthStartStr) >= 0
                && string.Compare(a.SlotDate, monthEndStr) <= 0
                && a.Status == AppointmentStatus.Active)
            .GroupBy(a => a.DoctorId)
            .Select(g => new { DoctorId = g.Key, Count = g.Count() })
            .ToListAsync(ct);

        await Task.WhenAll(todayCountTask, weekCountTask, monthTotalTask, monthCancelledTask, perDoctorTask);

        var todayCount = todayCountTask.Result;
        var weekCount = weekCountTask.Result;
        var monthTotal = monthTotalTask.Result;
        var monthCancelled = monthCancelledTask.Result;
        var perDoctorRaw = perDoctorTask.Result;

        // Догружаем имена врачей
        var doctorIds = perDoctorRaw.Select(p => p.DoctorId).ToList();
        var doctorNames = await _db.Doctors
            .Where(d => doctorIds.Contains(d.Id))
            .Select(d => new { d.Id, d.FullName })
            .ToDictionaryAsync(d => d.Id, d => d.FullName, ct);

        var perDoctor = perDoctorRaw
            .Select(p => new PerDoctorStats(
                p.DoctorId,
                doctorNames.GetValueOrDefault(p.DoctorId, $"#{p.DoctorId}"),
                p.Count))
            .OrderByDescending(p => p.Count)
            .ToList();

        var cancellationRate = monthTotal > 0
            ? (int)Math.Round((double)monthCancelled / monthTotal * 100)
            : 0;

        return new StatsResponse(todayCount, weekCount, monthTotal, cancellationRate, perDoctor);
    }
}
