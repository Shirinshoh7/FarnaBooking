using FarnaBooking.Application.Appointments.Services;
using FarnaBooking.Application.Auth.Services;
using FarnaBooking.Application.Catalog.Services;
using FarnaBooking.Application.Common.Services;
using FarnaBooking.Application.Doctors.Services;
using FarnaBooking.Application.Problems.Services;
using FarnaBooking.Application.Slots.Services;
using FarnaBooking.Application.Stats;
using FarnaBooking.Application.Users.Services;
using FluentValidation;
using Microsoft.Extensions.DependencyInjection;

namespace FarnaBooking.Application;

public static class ApplicationDependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        services.AddScoped<IConfigService, ConfigService>();
        services.AddScoped<ISlotService, SlotService>();
        services.AddScoped<IAppointmentService, AppointmentService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IDoctorService, DoctorService>();
        services.AddScoped<ICatalogService, CatalogService>();
        services.AddScoped<IProblemService, ProblemService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IStatsService, StatsService>();

        // Регистрируем все FluentValidation валидаторы автоматически
        services.AddValidatorsFromAssembly(typeof(ApplicationDependencyInjection).Assembly);

        return services;
    }
}
