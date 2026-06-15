using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Entities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace FarnaBooking.Api.Controllers;

/// <summary>
/// SMS: история, шаблоны, отправка вручную.
/// </summary>
[ApiController]
[Route("api/v1/sms")]
[Authorize(Roles = "Admin")]
public class SmsController : ControllerBase
{
    private readonly IAppDbContext _db;
    private readonly ISmsService _sms;
    private readonly ICurrentUser _currentUser;

    public SmsController(IAppDbContext db, ISmsService sms, ICurrentUser currentUser)
    {
        _db = db;
        _sms = sms;
        _currentUser = currentUser;
    }

    /// <summary>История SMS (последние 500).</summary>
    [HttpGet("logs")]
    public Task<List<SmsLog>> GetLogs(CancellationToken ct)
    {
        return _db.SmsLogs
            .OrderByDescending(s => s.SentAt)
            .Take(500)
            .ToListAsync(ct);
    }

    /// <summary>Список шаблонов SMS с настройками.</summary>
    [HttpGet("settings")]
    public Task<List<SmsSetting>> GetSettings(CancellationToken ct)
        => _db.SmsSettings.OrderBy(s => s.SmsType).ToListAsync(ct);

    /// <summary>Массовое обновление шаблонов (как в оригинале PUT /admin/sms-settings).</summary>
    [HttpPut("settings")]
    public async Task<List<SmsSetting>> UpdateSettingsBulk(
        [FromBody] List<SmsSettingItem> items, CancellationToken ct)
    {
        foreach (var item in items)
        {
            var existing = await _db.SmsSettings.FirstOrDefaultAsync(s => s.SmsType == item.SmsType, ct);
            if (existing is null) continue;  // несуществующие типы игнорируем
            existing.IsEnabled = item.IsEnabled;
            existing.TemplateText = item.TemplateText;
        }
        await _db.SaveChangesAsync(ct);
        return await _db.SmsSettings.OrderBy(s => s.SmsType).ToListAsync(ct);
    }

    /// <summary>Обновить один шаблон по типу.</summary>
    [HttpPut("settings/{smsType}")]
    public async Task<SmsSetting> UpdateSetting(
        string smsType, [FromBody] UpdateSmsSettingRequest request, CancellationToken ct)
    {
        var setting = await _db.SmsSettings.FirstOrDefaultAsync(s => s.SmsType == smsType, ct)
            ?? throw new NotFoundException($"SMS setting '{smsType}' not found");

        if (request.TemplateText != null) setting.TemplateText = request.TemplateText;
        if (request.IsEnabled.HasValue) setting.IsEnabled = request.IsEnabled.Value;

        await _db.SaveChangesAsync(ct);
        return setting;
    }

    /// <summary>Отправить произвольное SMS вручную (админу).</summary>
    [HttpPost("send")]
    public async Task<object> Send([FromBody] SendSmsRequest request, CancellationToken ct)
    {
        var success = await _sms.SendRawAsync(
            request.Phone, request.Text, "manual",
            sentByUserId: _currentUser.UserId,
            sentByName: _currentUser.FullName,
            ct);
        return new { success };
    }
}

public record UpdateSmsSettingRequest(string? TemplateText, bool? IsEnabled);
public record SendSmsRequest(string Phone, string Text);
public record SmsSettingItem(string SmsType, bool IsEnabled, string TemplateText);
