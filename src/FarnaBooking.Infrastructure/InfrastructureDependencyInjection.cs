using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Infrastructure.Auth;
using FarnaBooking.Infrastructure.BackgroundJobs;
using FarnaBooking.Infrastructure.Common;
using FarnaBooking.Infrastructure.Persistence;
using FarnaBooking.Infrastructure.Sms;
using FarnaBooking.Infrastructure.Storage;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace FarnaBooking.Infrastructure;

public static class InfrastructureDependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        // ===== Database =====
        var connectionString = config.GetConnectionString("Database")
            ?? throw new InvalidOperationException("ConnectionStrings:Database not configured");

        services.AddDbContext<AppDbContext>(opt =>
            opt.UseNpgsql(connectionString, npgsql =>
            {
                npgsql.MigrationsAssembly(typeof(AppDbContext).Assembly.FullName);
            }));

        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        // ===== Options =====
        services.Configure<JwtOptions>(config.GetSection("Jwt"));
        services.Configure<SmsOptions>(config.GetSection("Sms"));
        services.Configure<FileStorageOptions>(config.GetSection("FileStorage"));

        // ===== Common =====
        services.AddSingleton<IDateTimeProvider, DateTimeProvider>();

        // ===== Auth =====
        services.AddScoped<IPasswordHasher, BCryptPasswordHasher>();
        services.AddSingleton<IJwtTokenService, JwtTokenService>();

        // ===== Storage =====
        services.AddSingleton<IFileStorage, LocalFileStorage>();

        // ===== SMS =====
        // Выбор провайдера по конфигу: live → OSON, иначе Mock
        var smsMode = config["Sms:Mode"]?.ToLowerInvariant() ?? "mock";
        if (smsMode == "live")
        {
            services.AddHttpClient<OsonSmsProvider>();
            services.AddScoped<ISmsProvider>(sp => sp.GetRequiredService<OsonSmsProvider>());
        }
        else
        {
            services.AddScoped<ISmsProvider, MockSmsProvider>();
        }
        services.AddScoped<ISmsService, SmsService>();

        // ===== Background services =====
        services.AddHostedService<ReminderBackgroundService>();

        return services;
    }
}
