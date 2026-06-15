using System.Text.Json;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Entities;
using FarnaBooking.Domain.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;

namespace FarnaBooking.Infrastructure.Persistence;

public class AppDbContext : DbContext, IAppDbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Doctor> Doctors => Set<Doctor>();
    public DbSet<Service> Services => Set<Service>();
    public DbSet<ServiceCategory> ServiceCategories => Set<ServiceCategory>();
    public DbSet<Problem> Problems => Set<Problem>();
    public DbSet<ProblemDoctor> ProblemDoctors => Set<ProblemDoctor>();
    public DbSet<DoctorService> DoctorServices => Set<DoctorService>();
    public DbSet<ServiceCategoryMap> ServiceCategoryMaps => Set<ServiceCategoryMap>();
    public DbSet<Appointment> Appointments => Set<Appointment>();
    public DbSet<BlockedSlot> BlockedSlots => Set<BlockedSlot>();
    public DbSet<User> Users => Set<User>();
    public DbSet<SmsLog> SmsLogs => Set<SmsLog>();
    public DbSet<SmsSetting> SmsSettings => Set<SmsSetting>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();
    public DbSet<Config> Configs => Set<Config>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        // Enums храним как строки — проще миграций и читаемее в БД
        builder.Entity<User>().Property(x => x.Role).HasConversion<string>();
        builder.Entity<Appointment>().Property(x => x.Status).HasConversion<string>();
        builder.Entity<Appointment>().Property(x => x.CreatedBy).HasConversion<string>();
        builder.Entity<Appointment>().Property(x => x.ClientGender).HasConversion<string>();
        builder.Entity<Service>().Property(x => x.TargetGender).HasConversion<string>();
        builder.Entity<Problem>().Property(x => x.TargetGender).HasConversion<string>();

        // ===== Doctor =====
        builder.Entity<Doctor>(e =>
        {
            e.ToTable("doctors");
            e.HasKey(x => x.Id);
            e.Property(x => x.FullName).IsRequired();
            e.Property(x => x.Specialty).IsRequired();
            e.Property(x => x.BioRu).HasColumnType("text");
            e.Property(x => x.BioTj).HasColumnType("text");
            e.Property(x => x.BioEn).HasColumnType("text");

            // JSONB конверсия для WorkingHours
            e.Property(x => x.WorkingHours)
                .HasColumnType("jsonb")
                .HasConversion(
                    v => JsonSerializer.Serialize(v, JsonOpts),
                    v => JsonSerializer.Deserialize<WorkingHours>(v, JsonOpts) ?? WorkingHours.Default()
                );

            e.HasOne(x => x.User).WithOne(u => u.Doctor)
                .HasForeignKey<User>(u => u.DoctorId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // ===== Service =====
        builder.Entity<Service>(e =>
        {
            e.ToTable("services");
            e.HasKey(x => x.Id);
            e.Property(x => x.NameRu).IsRequired();
            e.Property(x => x.NameTj).IsRequired();
            e.Property(x => x.NameEn).IsRequired();
            e.HasIndex(x => x.IsActive);
        });

        // ===== ServiceCategory =====
        builder.Entity<ServiceCategory>(e =>
        {
            e.ToTable("service_categories");
            e.HasKey(x => x.Id);
            e.Property(x => x.NameRu).IsRequired();
            e.Property(x => x.NameTj).IsRequired();
            e.Property(x => x.NameEn).IsRequired();
            e.Property(x => x.Type).HasDefaultValue("problem");
        });

        // ===== Problem =====
        builder.Entity<Problem>(e =>
        {
            e.ToTable("problems");
            e.HasKey(x => x.Id);
            e.Property(x => x.LabelRu).IsRequired();
            e.Property(x => x.LabelTj).IsRequired();
            e.Property(x => x.LabelEn).IsRequired();
            e.HasIndex(x => x.CategoryId);
            e.HasIndex(x => new { x.IsActive, x.Order });

            e.HasOne(x => x.Category).WithMany(c => c.Problems)
                .HasForeignKey(x => x.CategoryId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // ===== ProblemDoctor (M:N) =====
        builder.Entity<ProblemDoctor>(e =>
        {
            e.ToTable("problem_doctors");
            e.HasKey(x => new { x.ProblemId, x.DoctorId });

            e.HasOne(x => x.Problem).WithMany(p => p.Doctors)
                .HasForeignKey(x => x.ProblemId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Doctor).WithMany(d => d.Problems)
                .HasForeignKey(x => x.DoctorId).OnDelete(DeleteBehavior.Cascade);
        });

        // ===== DoctorService (M:N) =====
        builder.Entity<DoctorService>(e =>
        {
            e.ToTable("doctor_services");
            e.HasKey(x => new { x.DoctorId, x.ServiceId });

            e.HasOne(x => x.Doctor).WithMany(d => d.Services)
                .HasForeignKey(x => x.DoctorId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Service).WithMany(s => s.Doctors)
                .HasForeignKey(x => x.ServiceId).OnDelete(DeleteBehavior.Cascade);
        });

        // ===== ServiceCategoryMap (M:N) =====
        builder.Entity<ServiceCategoryMap>(e =>
        {
            e.ToTable("service_category_map");
            e.HasKey(x => new { x.ServiceId, x.CategoryId });

            e.HasOne(x => x.Service).WithMany(s => s.Categories)
                .HasForeignKey(x => x.ServiceId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Category).WithMany(c => c.Services)
                .HasForeignKey(x => x.CategoryId).OnDelete(DeleteBehavior.Cascade);
        });

        // ===== User =====
        builder.Entity<User>(e =>
        {
            e.ToTable("users");
            e.HasKey(x => x.Id);
            e.Property(x => x.FullName).IsRequired();
            e.Property(x => x.Login).IsRequired();
            e.Property(x => x.PasswordHash).IsRequired();
            e.HasIndex(x => x.Login).IsUnique();
            e.HasIndex(x => x.DoctorId).IsUnique();
        });

        // ===== Appointment =====
        builder.Entity<Appointment>(e =>
        {
            e.ToTable("appointments");
            e.HasKey(x => x.Id);

            e.HasOne(x => x.Doctor).WithMany(d => d.Appointments)
                .HasForeignKey(x => x.DoctorId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(x => x.Service).WithMany(s => s.Appointments)
                .HasForeignKey(x => x.ServiceId).OnDelete(DeleteBehavior.SetNull);

            // КРИТИЧЕСКИЙ ИНДЕКС: защита от двойной брони того же слота
            e.HasIndex(x => new { x.DoctorId, x.SlotDate, x.SlotTime, x.Status })
                .IsUnique()
                .HasDatabaseName("uniq_active_slot");

            e.HasIndex(x => new { x.DoctorId, x.SlotDate });
            e.HasIndex(x => new { x.SlotDate, x.Status });
            e.HasIndex(x => x.ClientPhone);
        });

        // ===== BlockedSlot =====
        builder.Entity<BlockedSlot>(e =>
        {
            e.ToTable("blocked_slots");
            e.HasKey(x => x.Id);

            e.HasOne(x => x.Doctor).WithMany(d => d.BlockedSlots)
                .HasForeignKey(x => x.DoctorId).OnDelete(DeleteBehavior.Cascade);

            e.HasIndex(x => new { x.DoctorId, x.SlotDate, x.SlotTime }).IsUnique();
            e.HasIndex(x => new { x.DoctorId, x.SlotDate });
        });

        // ===== SmsLog =====
        builder.Entity<SmsLog>(e =>
        {
            e.ToTable("sms_log");
            e.HasKey(x => x.Id);
            e.Property(x => x.MessageText).HasColumnType("text");
            e.HasIndex(x => x.SentAt);
            e.HasIndex(x => new { x.SentByUserId, x.SentAt });
        });

        // ===== SmsSetting =====
        builder.Entity<SmsSetting>(e =>
        {
            e.ToTable("sms_settings");
            e.HasKey(x => x.Id);
            e.HasIndex(x => x.SmsType).IsUnique();
            e.Property(x => x.TemplateText).HasColumnType("text");
        });

        // ===== AuditLog =====
        builder.Entity<AuditLog>(e =>
        {
            e.ToTable("audit_log");
            e.HasKey(x => x.Id);
            e.Property(x => x.OldValue).HasColumnType("jsonb");
            e.Property(x => x.NewValue).HasColumnType("jsonb");
            e.HasIndex(x => new { x.Model, x.ModelId });
            e.HasIndex(x => x.CreatedAt);
        });

        // ===== Config =====
        builder.Entity<Config>(e =>
        {
            e.ToTable("config");
            e.HasKey(x => x.Key);
        });
    }

    private static readonly JsonSerializerOptions JsonOpts = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull
    };
}
