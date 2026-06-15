using FarnaBooking.Application.Problems.Dtos;
using FarnaBooking.Application.Problems.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FarnaBooking.Api.Controllers;

[ApiController]
[Route("api/v1/admin/problems")]
[Authorize(Roles = "Admin")]
public class ProblemsAdminController : ControllerBase
{
    private readonly IProblemService _problems;

    public ProblemsAdminController(IProblemService problems) => _problems = problems;

    [HttpGet]
    public Task<List<ProblemAdminDto>> GetAll(CancellationToken ct)
        => _problems.GetAllForAdminAsync(ct);

    [HttpPost]
    public async Task<ActionResult<ProblemAdminDto>> Create(
        [FromBody] CreateProblemRequest request, CancellationToken ct)
    {
        var result = await _problems.CreateAsync(request, ct);
        return CreatedAtAction(nameof(GetAll), new { id = result.Id }, result);
    }

    [HttpPut("{id:int}")]
    public Task<ProblemAdminDto> Update(int id, [FromBody] UpdateProblemRequest request, CancellationToken ct)
        => _problems.UpdateAsync(id, request, ct);

    [HttpDelete("{id:int}")]
    public async Task<object> Delete(int id, CancellationToken ct)
    {
        await _problems.DeleteAsync(id, ct);
        return new { deleted = true };
    }
}
