using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FarnaBooking.Api.Controllers;

/// <summary>
/// Настройки системы — длительность слота и другие глобальные опции.
/// </summary>
[ApiController]
[Route("api/v1/admin/config")]
[Authorize(Roles = "Admin")]
public class ConfigController : ControllerBase
{
    private readonly IConfigService _config;

    public ConfigController(IConfigService config) => _config = config;

    [HttpGet]
    public async Task<ConfigResponse> Get(CancellationToken ct)
        => new ConfigResponse(await _config.GetSlotDurationAsync(ct));

    [HttpPut]
    public async Task<ConfigResponse> Update([FromBody] UpdateConfigRequest request, CancellationToken ct)
    {
        // Разрешены только конкретные значения (как в оригинале)
        var allowed = new[] { 15, 30, 45, 60 };
        if (!allowed.Contains(request.SlotDurationMinutes))
            throw new BadRequestException("slotDurationMinutes must be one of: 15, 30, 45, 60");

        await _config.SetAsync(ConfigKeys.SlotDurationMinutes, request.SlotDurationMinutes.ToString(), ct);
        return new ConfigResponse(request.SlotDurationMinutes);
    }
}

public record ConfigResponse(int SlotDurationMinutes);
