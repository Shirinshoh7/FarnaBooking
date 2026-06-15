using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Application.Common.Interfaces;

/// <summary>
/// Сервис для работы с JWT токенами.
/// Реализация в Infrastructure.
/// </summary>
public interface IJwtTokenService
{
    string GenerateAccessToken(int userId, Role role, int? doctorId);
    string GenerateRefreshToken(int userId, Role role, int? doctorId, TimeSpan lifetime);
    JwtPayload? ValidateRefreshToken(string token);
}

public record JwtPayload(int UserId, Role Role, int? DoctorId);

/// <summary>
/// Хеширование паролей (BCrypt).
/// </summary>
public interface IPasswordHasher
{
    string Hash(string password);
    bool Verify(string password, string hash);
}

/// <summary>
/// Провайдер текущего времени. Через интерфейс — чтобы мокать в тестах.
/// </summary>
public interface IDateTimeProvider
{
    DateTime UtcNow { get; }

    /// <summary>Дата сегодня в Душанбе (YYYY-MM-DD).</summary>
    string DushanbeToday();

    /// <summary>Текущие минуты от начала дня по Душанбе.</summary>
    int DushanbeMinutesOfDay();
}

/// <summary>
/// Хранилище файлов (фото врачей). Локально или в Google Cloud Storage.
/// </summary>
public interface IFileStorage
{
    /// <summary>Сохранить файл и вернуть публичный URL.</summary>
    Task<string> SaveAsync(byte[] content, string fileName, string contentType, CancellationToken ct = default);
}

/// <summary>
/// Контекст текущего пользователя из JWT.
/// </summary>
public interface ICurrentUser
{
    int? UserId { get; }
    Role? Role { get; }
    int? DoctorId { get; }
    string? FullName { get; }
    bool IsAuthenticated { get; }
}
