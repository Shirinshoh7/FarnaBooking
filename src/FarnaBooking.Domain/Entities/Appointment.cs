using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Domain.Entities;

public class Appointment
{
    public int Id { get; set; }
    public int DoctorId { get; set; }
    public Doctor Doctor { get; set; } = null!;

    public string ClientName { get; set; } = string.Empty;
    public string ClientPhone { get; set; } = string.Empty;  // +992XXXXXXXXX
    public Gender? ClientGender { get; set; }

    public int? ServiceId { get; set; }
    public Service? Service { get; set; }

    /// <summary>Дата приёма в формате YYYY-MM-DD (как строка для прямого сравнения).</summary>
    public string SlotDate { get; set; } = string.Empty;

    /// <summary>Время приёма в формате HH:mm (как строка).</summary>
    public string SlotTime { get; set; } = string.Empty;

    public AppointmentStatus Status { get; set; } = AppointmentStatus.Active;
    public bool SmsSent { get; set; }
    public bool ReminderSent { get; set; }
    public CreatedBy CreatedBy { get; set; } = CreatedBy.Client;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class BlockedSlot
{
    public int Id { get; set; }
    public int DoctorId { get; set; }
    public Doctor Doctor { get; set; } = null!;
    public string SlotDate { get; set; } = string.Empty;  // YYYY-MM-DD
    public string SlotTime { get; set; } = string.Empty;  // HH:mm
    public string BlockedBy { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
