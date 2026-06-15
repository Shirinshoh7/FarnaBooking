using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace FarnaBooking.Infrastructure.Sms;

/// <summary>
/// Высокоуровневый SMS-сервис: проверяет настройки, рендерит шаблон, отправляет и логирует.
/// </summary>
public class SmsService : ISmsService
{
    private readonly IAppDbContext _db;
    private readonly ISmsProvider _provider;
    private readonly ILogger<SmsService> _logger;

    public SmsService(IAppDbContext db, ISmsProvider provider, ILogger<SmsService> logger)
    {
        _db = db;
        _provider = provider;
        _logger = logger;
    }

    public async Task<bool> SendAsync(
        string smsType, string phone, Dictionary<string, string> variables, CancellationToken ct = default)
    {
        // 1. Берём настройку для этого типа SMS
        var setting = await _db.SmsSettings.FirstOrDefaultAsync(s => s.SmsType == smsType, ct);
        if (setting is null)
        {
            _logger.LogWarning("SMS setting not found for type {SmsType}", smsType);
            return false;
        }
        if (!setting.IsEnabled)
        {
            _logger.LogInformation("SMS type {SmsType} is disabled", smsType);
            return false;
        }

        // 2. Рендерим шаблон: {var} → значение
        var text = RenderTemplate(setting.TemplateText, variables);

        // 3. Отправляем через провайдер
        return await SendRawAsync(phone, text, smsType, sentByUserId: null, sentByName: null, ct);
    }

    public async Task<bool> SendRawAsync(
        string phone, string text, string smsType,
        int? sentByUserId = null, string? sentByName = null, CancellationToken ct = default)
    {
        var success = await _provider.SendAsync(phone, text, ct);

        // 4. Логируем в БД
        _db.SmsLogs.Add(new SmsLog
        {
            RecipientPhone = phone,
            MessageText = text,
            SmsType = smsType,
            Status = success ? "sent" : "failed",
            SentByUserId = sentByUserId,
            SentByName = sentByName
        });
        await _db.SaveChangesAsync(ct);

        return success;
    }

    private static string RenderTemplate(string template, Dictionary<string, string> variables)
    {
        var result = template;
        foreach (var (key, value) in variables)
            result = result.Replace("{" + key + "}", value);
        return result;
    }
}
