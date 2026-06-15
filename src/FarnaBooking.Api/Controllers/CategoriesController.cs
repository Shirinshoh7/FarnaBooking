using FarnaBooking.Application.Catalog.Dtos;
using FarnaBooking.Application.Catalog.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace FarnaBooking.Api.Controllers;

[ApiController]
[Route("api/v1/admin/categories")]
[Authorize(Roles = "Admin")]
public class CategoriesController : ControllerBase
{
    private readonly ICatalogService _catalog;

    public CategoriesController(ICatalogService catalog) => _catalog = catalog;

    [HttpGet]
    public Task<List<CategoryAdminDto>> GetAll(CancellationToken ct)
        => _catalog.GetAllCategoriesForAdminAsync(ct);

    [HttpPost]
    public async Task<ActionResult<CategoryAdminDto>> Create(
        [FromBody] CreateCategoryRequest request, CancellationToken ct)
    {
        var result = await _catalog.CreateCategoryAsync(request, ct);
        return CreatedAtAction(nameof(GetAll), new { id = result.Id }, result);
    }

    [HttpPut("{id:int}")]
    public Task<CategoryAdminDto> Update(int id, [FromBody] UpdateCategoryRequest request, CancellationToken ct)
        => _catalog.UpdateCategoryAsync(id, request, ct);

    [HttpDelete("{id:int}")]
    public async Task<object> Delete(int id, CancellationToken ct)
    {
        await _catalog.DeleteCategoryAsync(id, ct);
        return new { deleted = true };
    }

    /// <summary>Назначить услуги категории (полная замена связей).</summary>
    [HttpPut("{id:int}/services")]
    public async Task<object> SetServices(int id, [FromBody] SetIdsRequest request, CancellationToken ct)
    {
        await _catalog.SetCategoryServicesAsync(id, request.Ids, ct);
        return new { ok = true };
    }

    /// <summary>Назначить проблемы категории (полная замена связей).</summary>
    [HttpPut("{id:int}/problems")]
    public async Task<object> SetProblems(int id, [FromBody] SetIdsRequest request, CancellationToken ct)
    {
        await _catalog.SetCategoryProblemsAsync(id, request.Ids, ct);
        return new { ok = true };
    }
}

public record SetIdsRequest(List<int> Ids);
