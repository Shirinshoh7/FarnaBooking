namespace FarnaBooking.Application.Common.Interfaces;

/// <summary>
/// Низкоуровневый провайдер SMS (OSON или Mock).
/// Используется только сервисом SmsService.
/// </summary>
public interface ISmsProvider
{
    /// <summary>
    /// Отправить SMS. Возвращает true при успехе.
    /// Ошибки не выбрасываем — SMS не критичны для основной логики.
    /// </summary>
    Task<bool> SendAsync(string phone, string text, CancellationToken ct = default);
}

/// <summary>
/// Сервис высокого уровня для отправки шаблонных SMS.
/// Подставляет переменные в шаблон, проверяет настройки, логирует в БД.
/// </summary>
public interface ISmsService
{
    /// <summary>
    /// Отправить SMS по типу (booking_confirmed, reminder, cancelled, etc).
    /// Шаблон берётся из таблицы sms_settings, переменные подставляются в {placeholders}.
    /// </summary>
    Task<bool> SendAsync(
        string smsType,
        string phone,
        Dictionary<string, string> variables,
        CancellationToken ct = default);

    /// <summary>
    /// Отправить произвольное SMS (используется админами).
    /// </summary>
    Task<bool> SendRawAsync(
        string phone,
        string text,
        string smsType,
        int? sentByUserId = null,
        string? sentByName = null,
        CancellationToken ct = default);
}
