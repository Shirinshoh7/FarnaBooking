using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Domain.Entities;

public class User
{
    public int Id { get; set; }
    public Role Role { get; set; }
    public int? DoctorId { get; set; }
    public Doctor? Doctor { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string Login { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class SmsLog
{
    public int Id { get; set; }
    public string RecipientPhone { get; set; } = string.Empty;
    public string MessageText { get; set; } = string.Empty;
    public string SmsType { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;  // "sent" | "failed"
    public DateTime SentAt { get; set; } = DateTime.UtcNow;
    public int? SentByUserId { get; set; }
    public string? SentByName { get; set; }
}

public class SmsSetting
{
    public int Id { get; set; }
    public string SmsType { get; set; } = string.Empty;  // unique
    public bool IsEnabled { get; set; } = true;
    public string TemplateText { get; set; } = string.Empty;
}

public class AuditLog
{
    public int Id { get; set; }
    public string Model { get; set; } = string.Empty;
    public int ModelId { get; set; }
    public string Action { get; set; } = string.Empty;  // "create" | "update" | "delete"
    public string? OldValue { get; set; }  // JSON
    public string? NewValue { get; set; }  // JSON
    public int? UserId { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Config
{
    public string Key { get; set; } = string.Empty;
    public string Value { get; set; } = string.Empty;
}
