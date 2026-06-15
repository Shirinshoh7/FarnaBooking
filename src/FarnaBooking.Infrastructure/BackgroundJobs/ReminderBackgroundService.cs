using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Enums;
using FarnaBooking.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace FarnaBooking.Infrastructure.BackgroundJobs;

/// <summary>
/// Каждые 15 минут отправляет напоминания за ~2 часа до приёма.
/// Использует PostgreSQL advisory lock для защиты от запуска на нескольких инстансах одновременно.
/// </summary>
public class ReminderBackgroundService : BackgroundService
{
    private readonly IServiceProvider _serviceProvider;
    private readonly ILogger<ReminderBackgroundService> _logger;
    private const int AdvisoryLockId = 42;

    public ReminderBackgroundService(IServiceProvider serviceProvider, ILogger<ReminderBackgroundService> logger)
    {
        _serviceProvider = serviceProvider;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("[Reminder] Background job started, runs every 15 minutes");

        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(15));

        // Первый запуск сразу
        await RunOnceSafely(stoppingToken);

        while (await timer.WaitForNextTickAsync(stoppingToken))
        {
            await RunOnceSafely(stoppingToken);
        }
    }

    private async Task RunOnceSafely(CancellationToken ct)
    {
        try { await RunOnce(ct); }
        catch (Exception ex)
        {
            _logger.LogError(ex, "[Reminder] Failed");
        }
    }

    private async Task RunOnce(CancellationToken ct)
    {
        // Создаём scope, чтобы получить scoped-сервисы
        using var scope = _serviceProvider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var sms = scope.ServiceProvider.GetRequiredService<ISmsService>();

        // Advisory lock: только один инстанс приложения за раз.
        // Используем raw ADO.NET через подключение EF Core — это самый надёжный способ.
        var connection = db.Database.GetDbConnection();
        if (connection.State != System.Data.ConnectionState.Open)
            await connection.OpenAsync(ct);

        bool lockObtained;
        await using (var cmd = connection.CreateCommand())
        {
            cmd.CommandText = $"SELECT pg_try_advisory_lock({AdvisoryLockId})";
            var result = await cmd.ExecuteScalarAsync(ct);
            lockObtained = result is bool b && b;
        }

        if (!lockObtained)
        {
            _logger.LogDebug("[Reminder] Lock not obtained, skipping run");
            return;
        }

        try
        {
            var now = DateTime.UtcNow;
            // Окно: от now+105 минут до now+135 минут (т.е. примерно за 2 часа)
            var windowStart = now.AddMinutes(105);
            var windowEnd = now.AddMinutes(135);

            var dateStr = now.ToString("yyyy-MM-dd");
            var startTime = windowStart.ToString("HH:mm");
            var endTime = windowEnd.ToString("HH:mm");

            var due = await db.Appointments
                .Include(a => a.Doctor)
                .Where(a => a.Status == AppointmentStatus.Active
                    && !a.ReminderSent
                    && a.SlotDate == dateStr
                    && string.Compare(a.SlotTime, startTime) >= 0
                    && string.Compare(a.SlotTime, endTime) <= 0)
                .ToListAsync(ct);

            _logger.LogInformation("[Reminder] Found {Count} appointments to remind", due.Count);

            foreach (var appt in due)
            {
                await sms.SendAsync("reminder", appt.ClientPhone, new Dictionary<string, string>
                {
                    ["doctor"] = appt.Doctor.FullName,
                    ["time"] = appt.SlotTime
                }, ct);

                appt.ReminderSent = true;
            }

            await db.SaveChangesAsync(ct);
        }
        finally
        {
            await db.Database.ExecuteSqlRawAsync($"SELECT pg_advisory_unlock({AdvisoryLockId})", ct);
        }
    }
}
