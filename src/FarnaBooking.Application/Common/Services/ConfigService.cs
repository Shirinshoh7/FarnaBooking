using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FarnaBooking.Application.Common.Services;

public class ConfigService : IConfigService
{
    private const int DefaultSlotDurationMinutes = 30;

    private readonly IAppDbContext _db;

    public ConfigService(IAppDbContext db)
    {
        _db = db;
    }

    public async Task<int> GetSlotDurationAsync(CancellationToken ct = default)
    {
        var value = await GetAsync(ConfigKeys.SlotDurationMinutes, ct);
        if (value is null) return DefaultSlotDurationMinutes;
        return int.TryParse(value, out var n) && n > 0 ? n : DefaultSlotDurationMinutes;
    }

    public async Task<string?> GetAsync(string key, CancellationToken ct = default)
    {
        var row = await _db.Configs.FirstOrDefaultAsync(c => c.Key == key, ct);
        return row?.Value;
    }

    public async Task SetAsync(string key, string value, CancellationToken ct = default)
    {
        var row = await _db.Configs.FirstOrDefaultAsync(c => c.Key == key, ct);
        if (row is null)
        {
            _db.Configs.Add(new Config { Key = key, Value = value });
        }
        else
        {
            row.Value = value;
        }
        await _db.SaveChangesAsync(ct);
    }
}
