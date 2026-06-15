namespace FarnaBooking.Application.Common.Services;

/// <summary>
/// Глобальные настройки системы (длительность слота и т.п.).
/// </summary>
public interface IConfigService
{
    /// <summary>Длительность одного слота в минутах. По умолчанию 30.</summary>
    Task<int> GetSlotDurationAsync(CancellationToken ct = default);

    Task<string?> GetAsync(string key, CancellationToken ct = default);
    Task SetAsync(string key, string value, CancellationToken ct = default);
}

public static class ConfigKeys
{
    public const string SlotDurationMinutes = "slot_duration_minutes";
}
