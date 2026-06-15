using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Entities;
using FarnaBooking.Domain.Enums;
using FarnaBooking.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace FarnaBooking.Infrastructure.Persistence;

/// <summary>
/// Создаёт админа и стандартные SMS-шаблоны при первом старте.
/// </summary>
public static class DatabaseSeeder
{
    public static async Task SeedAsync(IServiceProvider provider)
    {
        using var scope = provider.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var hasher = scope.ServiceProvider.GetRequiredService<IPasswordHasher>();
        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var logger = scope.ServiceProvider.GetRequiredService<ILogger<AppDbContext>>();

        // 1. Админ
        var adminLogin = config["Admin:Login"] ?? "admin";
        var hasAdmin = await db.Users.AnyAsync(u => u.Login == adminLogin);
        if (!hasAdmin)
        {
            db.Users.Add(new User
            {
                Login = adminLogin,
                PasswordHash = hasher.Hash(config["Admin:Password"] ?? "admin123"),
                FullName = config["Admin:FullName"] ?? "Главный администратор",
                Phone = config["Admin:Phone"],
                Role = Role.Admin
            });
            logger.LogInformation("Seeded admin user: {Login}", adminLogin);
        }

        // 2. SMS-шаблоны (если ещё нет)
        var templates = new[]
        {
            ("booking_confirmed", "Здравствуйте, {client_name}! Вы записаны к врачу {doctor} на {date} в {time}. Farna Euroclinic"),
            ("reminder",          "Напоминаем: сегодня в {time} ваш приём у врача {doctor}. Farna Euroclinic"),
            ("cancelled",         "Ваша запись к {doctor} на {date} отменена. Farna Euroclinic"),
            ("rescheduled",       "Ваша запись перенесена: {doctor}, {new_date} в {new_time}. Farna Euroclinic"),
            ("doctor_new",        "Новая запись: {client_name} на {date} в {time}"),
            ("consultant_new",    "Новая запись к {doctor}: {client_name} на {date} в {time}"),
        };

        foreach (var (type, text) in templates)
        {
            var exists = await db.SmsSettings.AnyAsync(s => s.SmsType == type);
            if (!exists)
            {
                db.SmsSettings.Add(new SmsSetting
                {
                    SmsType = type,
                    IsEnabled = true,
                    TemplateText = text
                });
            }
        }

        // 3. Длительность слота по умолчанию
        var hasDuration = await db.Configs.AnyAsync(c => c.Key == "slot_duration_minutes");
        if (!hasDuration)
        {
            db.Configs.Add(new Config { Key = "slot_duration_minutes", Value = "30" });
        }

        await db.SaveChangesAsync();
        logger.LogInformation("Database seeding completed");
    }
}
