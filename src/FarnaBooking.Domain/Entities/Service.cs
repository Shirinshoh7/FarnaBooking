using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Domain.Entities;

public class Service
{
    public int Id { get; set; }
    public string NameRu { get; set; } = string.Empty;
    public string NameTj { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public int DurationMinutes { get; set; } = 30;
    public Gender? TargetGender { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<ServiceCategoryMap> Categories { get; set; } = new List<ServiceCategoryMap>();
    public ICollection<DoctorService> Doctors { get; set; } = new List<DoctorService>();
    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
}
