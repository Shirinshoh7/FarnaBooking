using FarnaBooking.Application.Stats;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FarnaBooking.Api.Controllers;

/// <summary>
/// Статистика для дашборда админа.
/// </summary>
[ApiController]
[Route("api/v1/admin/stats")]
[Authorize(Roles = "Admin")]
public class StatsController : ControllerBase
{
    private readonly IStatsService _stats;

    public StatsController(IStatsService stats) => _stats = stats;

    [HttpGet]
    public Task<StatsResponse> Get(CancellationToken ct) => _stats.GetDashboardAsync(ct);
}
