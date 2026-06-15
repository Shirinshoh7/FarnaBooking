namespace FarnaBooking.Domain.Entities;

public class Doctor
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Specialty { get; set; } = string.Empty;
    public string? PhotoUrl { get; set; }
    public string? BioRu { get; set; }
    public string? BioTj { get; set; }
    public string? BioEn { get; set; }
    public string? Phone { get; set; }
    public bool IsActive { get; set; } = true;

    /// <summary>Рабочие часы по дням недели. Хранится как JSONB.</summary>
    public WorkingHours WorkingHours { get; set; } = WorkingHours.Default();

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    /// <summary>Мягкое удаление (soft delete). null = активный.</summary>
    public DateTime? DeletedAt { get; set; }

    // Навигационные свойства
    public ICollection<DoctorService> Services { get; set; } = new List<DoctorService>();
    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
    public ICollection<BlockedSlot> BlockedSlots { get; set; } = new List<BlockedSlot>();
    public ICollection<ProblemDoctor> Problems { get; set; } = new List<ProblemDoctor>();
    public User? User { get; set; }
}
