using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Application.Users.Dtos;

public record StaffUserDto(
    int Id,
    Role Role,
    string FullName,
    string? Phone,
    string Login,
    int? DoctorId,
    DateTime CreatedAt
);

public record CreateStaffRequest(
    Role Role,
    string FullName,
    string? Phone,
    int? DoctorId,
    bool? SendSms
);

public record CreateStaffResponse(
    int Id,
    Role Role,
    string FullName,
    string? Phone,
    string Login,
    string Password,        // ВРЕМЕННЫЙ пароль показывается админу один раз
    int? DoctorId
);

public record UpdateStaffRequest(
    string? FullName,
    string? Phone,
    string? Login,
    string? Password
);
