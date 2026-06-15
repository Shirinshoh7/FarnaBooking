using FarnaBooking.Application.Catalog.Dtos;
using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FarnaBooking.Application.Catalog.Services;

public interface ICatalogService
{
    // Категории (публичные)
    Task<List<CategoryDto>> GetActiveCategoriesAsync(string? type, CancellationToken ct = default);

    // Категории (админ CRUD)
    Task<List<CategoryAdminDto>> GetAllCategoriesForAdminAsync(CancellationToken ct = default);
    Task<CategoryAdminDto> CreateCategoryAsync(CreateCategoryRequest request, CancellationToken ct = default);
    Task<CategoryAdminDto> UpdateCategoryAsync(int id, UpdateCategoryRequest request, CancellationToken ct = default);
    Task DeleteCategoryAsync(int id, CancellationToken ct = default);

    // Управление связями категория ↔ услуги / проблемы
    Task SetCategoryServicesAsync(int categoryId, List<int> serviceIds, CancellationToken ct = default);
    Task SetCategoryProblemsAsync(int categoryId, List<int> problemIds, CancellationToken ct = default);

    // Услуги (публичные)
    Task<List<ServiceListItem>> GetActiveServicesAsync(int? categoryId, CancellationToken ct = default);

    // Услуги (админ)
    Task<List<ServiceDetailsDto>> GetAllServicesForAdminAsync(CancellationToken ct = default);
    Task<ServiceDetailsDto> CreateServiceAsync(CreateServiceRequest request, CancellationToken ct = default);
    Task<ServiceDetailsDto> UpdateServiceAsync(int id, UpdateServiceRequest request, CancellationToken ct = default);
    Task DeactivateServiceAsync(int id, CancellationToken ct = default);
}

public class CatalogService : ICatalogService
{
    private readonly IAppDbContext _db;

    public CatalogService(IAppDbContext db)
    {
        _db = db;
    }

    public async Task<List<CategoryDto>> GetActiveCategoriesAsync(string? type, CancellationToken ct = default)
    {
        var query = _db.ServiceCategories.Where(c => c.IsActive);
        if (!string.IsNullOrEmpty(type))
            query = query.Where(c => c.Type == type);

        return await query
            .OrderBy(c => c.Order).ThenBy(c => c.Id)
            .Select(c => new CategoryDto(c.Id, c.NameRu, c.NameTj, c.NameEn, c.Type))
            .ToListAsync(ct);
    }

    public async Task<List<CategoryAdminDto>> GetAllCategoriesForAdminAsync(CancellationToken ct = default)
    {
        var categories = await _db.ServiceCategories
            .OrderBy(c => c.Order).ThenBy(c => c.Id)
            .ToListAsync(ct);
        return categories.Select(MapCategoryAdmin).ToList();
    }

    public async Task<CategoryAdminDto> CreateCategoryAsync(CreateCategoryRequest request, CancellationToken ct = default)
    {
        var category = new ServiceCategory
        {
            NameRu = request.NameRu,
            NameTj = request.NameTj,
            NameEn = request.NameEn,
            Type = request.Type ?? "problem",
            IsActive = request.IsActive ?? true,
            Order = request.Order ?? 0
        };
        _db.ServiceCategories.Add(category);
        await _db.SaveChangesAsync(ct);
        return MapCategoryAdmin(category);
    }

    public async Task<CategoryAdminDto> UpdateCategoryAsync(int id, UpdateCategoryRequest request, CancellationToken ct = default)
    {
        var category = await _db.ServiceCategories.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new NotFoundException("Category not found");

        if (request.NameRu != null) category.NameRu = request.NameRu;
        if (request.NameTj != null) category.NameTj = request.NameTj;
        if (request.NameEn != null) category.NameEn = request.NameEn;
        if (request.Type != null) category.Type = request.Type;
        if (request.IsActive.HasValue) category.IsActive = request.IsActive.Value;
        if (request.Order.HasValue) category.Order = request.Order.Value;

        await _db.SaveChangesAsync(ct);
        return MapCategoryAdmin(category);
    }

    public async Task DeleteCategoryAsync(int id, CancellationToken ct = default)
    {
        var category = await _db.ServiceCategories.FirstOrDefaultAsync(c => c.Id == id, ct)
            ?? throw new NotFoundException("Category not found");
        _db.ServiceCategories.Remove(category);
        await _db.SaveChangesAsync(ct);
    }

    public async Task SetCategoryServicesAsync(int categoryId, List<int> serviceIds, CancellationToken ct = default)
    {
        var category = await _db.ServiceCategories
            .Include(c => c.Services)
            .FirstOrDefaultAsync(c => c.Id == categoryId, ct)
            ?? throw new NotFoundException("Category not found");

        category.Services.Clear();
        foreach (var sid in serviceIds.Distinct())
            category.Services.Add(new ServiceCategoryMap { ServiceId = sid });

        await _db.SaveChangesAsync(ct);
    }

    public async Task SetCategoryProblemsAsync(int categoryId, List<int> problemIds, CancellationToken ct = default)
    {
        var category = await _db.ServiceCategories
            .Include(c => c.Problems)
            .FirstOrDefaultAsync(c => c.Id == categoryId, ct)
            ?? throw new NotFoundException("Category not found");

        // У Problem есть CategoryId (1:N через FK, не M:N).
        // Сбрасываем CategoryId у всех текущих проблем категории и проставляем новым.
        var allProblems = await _db.Problems.Where(p => p.CategoryId == categoryId).ToListAsync(ct);
        foreach (var p in allProblems) p.CategoryId = null;

        var newProblems = await _db.Problems.Where(p => problemIds.Contains(p.Id)).ToListAsync(ct);
        foreach (var p in newProblems) p.CategoryId = categoryId;

        await _db.SaveChangesAsync(ct);
    }

    private static CategoryAdminDto MapCategoryAdmin(ServiceCategory c) => new(
        c.Id, c.NameRu, c.NameTj, c.NameEn, c.Type, c.IsActive, c.Order
    );

    public async Task<List<ServiceListItem>> GetActiveServicesAsync(int? categoryId, CancellationToken ct = default)
    {
        var query = _db.Services.Where(s => s.IsActive);
        if (categoryId.HasValue)
            query = query.Where(s => s.Categories.Any(c => c.CategoryId == categoryId.Value));

        var services = await query
            .OrderBy(s => s.NameRu)
            .Include(s => s.Categories)
            .ToListAsync(ct);

        return services.Select(s => new ServiceListItem(
            s.Id, s.NameRu, s.NameTj, s.NameEn, s.DurationMinutes, s.TargetGender,
            s.Categories.Select(c => c.CategoryId).ToList()
        )).ToList();
    }

    public async Task<List<ServiceDetailsDto>> GetAllServicesForAdminAsync(CancellationToken ct = default)
    {
        var services = await _db.Services
            .OrderBy(s => s.NameRu)
            .Include(s => s.Doctors)
            .Include(s => s.Categories)
            .ToListAsync(ct);

        return services.Select(s => new ServiceDetailsDto(
            s.Id, s.NameRu, s.NameTj, s.NameEn, s.DurationMinutes, s.TargetGender, s.IsActive,
            s.Categories.Select(c => c.CategoryId).ToList(),
            s.Doctors.Select(d => d.DoctorId).ToList()
        )).ToList();
    }

    public async Task<ServiceDetailsDto> CreateServiceAsync(CreateServiceRequest request, CancellationToken ct = default)
    {
        var service = new Service
        {
            NameRu = request.NameRu,
            NameTj = request.NameTj,
            NameEn = request.NameEn,
            DurationMinutes = request.DurationMinutes ?? 30,
            TargetGender = request.TargetGender,
            IsActive = request.IsActive ?? true
        };

        if (request.CategoryIds is { Count: > 0 })
        {
            foreach (var categoryId in request.CategoryIds.Distinct())
                service.Categories.Add(new ServiceCategoryMap { CategoryId = categoryId });
        }

        if (request.DoctorIds is { Count: > 0 })
        {
            foreach (var doctorId in request.DoctorIds.Distinct())
                service.Doctors.Add(new DoctorService { DoctorId = doctorId });
        }

        _db.Services.Add(service);
        await _db.SaveChangesAsync(ct);

        return MapToDetails(service);
    }

    public async Task<ServiceDetailsDto> UpdateServiceAsync(int id, UpdateServiceRequest request, CancellationToken ct = default)
    {
        var service = await _db.Services
            .Include(s => s.Categories)
            .Include(s => s.Doctors)
            .FirstOrDefaultAsync(s => s.Id == id, ct)
            ?? throw new NotFoundException("Service not found");

        if (request.NameRu != null) service.NameRu = request.NameRu;
        if (request.NameTj != null) service.NameTj = request.NameTj;
        if (request.NameEn != null) service.NameEn = request.NameEn;
        if (request.DurationMinutes.HasValue) service.DurationMinutes = request.DurationMinutes.Value;
        if (request.TargetGender != null) service.TargetGender = request.TargetGender;
        if (request.IsActive.HasValue) service.IsActive = request.IsActive.Value;

        if (request.CategoryIds != null)
        {
            service.Categories.Clear();
            foreach (var categoryId in request.CategoryIds.Distinct())
                service.Categories.Add(new ServiceCategoryMap { CategoryId = categoryId });
        }

        if (request.DoctorIds != null)
        {
            service.Doctors.Clear();
            foreach (var doctorId in request.DoctorIds.Distinct())
                service.Doctors.Add(new DoctorService { DoctorId = doctorId });
        }

        await _db.SaveChangesAsync(ct);
        return MapToDetails(service);
    }

    public async Task DeactivateServiceAsync(int id, CancellationToken ct = default)
    {
        var service = await _db.Services.FirstOrDefaultAsync(s => s.Id == id, ct)
            ?? throw new NotFoundException("Service not found");

        service.IsActive = false;
        await _db.SaveChangesAsync(ct);
    }

    private static ServiceDetailsDto MapToDetails(Service s) => new(
        s.Id, s.NameRu, s.NameTj, s.NameEn, s.DurationMinutes, s.TargetGender, s.IsActive,
        s.Categories.Select(c => c.CategoryId).ToList(),
        s.Doctors.Select(d => d.DoctorId).ToList()
    );
}
