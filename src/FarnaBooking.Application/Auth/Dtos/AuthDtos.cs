using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Application.Auth.Dtos;

public record LoginRequest(string Login, string Password, bool Remember = false);

public record LoginResponse(
    string AccessToken,
    string RefreshToken,
    UserDto User
);

public record RefreshRequest(string RefreshToken);

public record RefreshResponse(string AccessToken, string RefreshToken);

public record UserDto(int Id, Role Role, string FullName, int? DoctorId);

public record MeResponse(int Id, Role Role, string FullName, string? Phone, int? DoctorId);
