using FarnaBooking.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FarnaBooking.Application.Common.Interfaces;

/// <summary>
/// Интерфейс БД-контекста. Application слой работает только с этим, не с конкретным AppDbContext.
/// Это позволяет легко мокать и не зависеть от EF Core напрямую.
/// </summary>
public interface IAppDbContext
{
    DbSet<Doctor> Doctors { get; }
    DbSet<Service> Services { get; }
    DbSet<ServiceCategory> ServiceCategories { get; }
    DbSet<Problem> Problems { get; }
    DbSet<ProblemDoctor> ProblemDoctors { get; }
    DbSet<DoctorService> DoctorServices { get; }
    DbSet<ServiceCategoryMap> ServiceCategoryMaps { get; }
    DbSet<Appointment> Appointments { get; }
    DbSet<BlockedSlot> BlockedSlots { get; }
    DbSet<User> Users { get; }
    DbSet<SmsLog> SmsLogs { get; }
    DbSet<SmsSetting> SmsSettings { get; }
    DbSet<AuditLog> AuditLogs { get; }
    DbSet<Config> Configs { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

    Microsoft.EntityFrameworkCore.Infrastructure.DatabaseFacade Database { get; }
}
