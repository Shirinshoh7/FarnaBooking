using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Application.Problems.Dtos;
using FarnaBooking.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace FarnaBooking.Application.Problems.Services;

public interface IProblemService
{
    Task<List<ProblemDto>> GetActiveAsync(int? categoryId, CancellationToken ct = default);
    Task<List<ProblemAdminDto>> GetAllForAdminAsync(CancellationToken ct = default);
    Task<ProblemAdminDto> CreateAsync(CreateProblemRequest request, CancellationToken ct = default);
    Task<ProblemAdminDto> UpdateAsync(int id, UpdateProblemRequest request, CancellationToken ct = default);
    Task DeleteAsync(int id, CancellationToken ct = default);
}

public class ProblemService : IProblemService
{
    private readonly IAppDbContext _db;

    public ProblemService(IAppDbContext db) => _db = db;

    public async Task<List<ProblemDto>> GetActiveAsync(int? categoryId, CancellationToken ct = default)
    {
        var query = _db.Problems.Where(p => p.IsActive);
        if (categoryId.HasValue)
            query = query.Where(p => p.CategoryId == categoryId.Value);

        var list = await query
            .OrderBy(p => p.Order).ThenBy(p => p.Id)
            .Include(p => p.Doctors)
            .ToListAsync(ct);

        return list.Select(p => new ProblemDto(
            p.Id, p.LabelRu, p.LabelTj, p.LabelEn,
            p.TargetGender, p.CategoryId,
            p.Doctors.Select(d => d.DoctorId).ToList()
        )).ToList();
    }

    public async Task<List<ProblemAdminDto>> GetAllForAdminAsync(CancellationToken ct = default)
    {
        var list = await _db.Problems
            .OrderBy(p => p.Order).ThenBy(p => p.Id)
            .Include(p => p.Doctors)
            .ToListAsync(ct);

        return list.Select(MapToAdmin).ToList();
    }

    public async Task<ProblemAdminDto> CreateAsync(CreateProblemRequest request, CancellationToken ct = default)
    {
        var problem = new Problem
        {
            LabelRu = request.LabelRu,
            LabelTj = request.LabelTj,
            LabelEn = request.LabelEn,
            TargetGender = request.TargetGender,
            IsActive = request.IsActive ?? true,
            Order = request.Order ?? 0,
            CategoryId = request.CategoryId
        };

        if (request.DoctorIds is { Count: > 0 })
        {
            foreach (var doctorId in request.DoctorIds.Distinct())
                problem.Doctors.Add(new ProblemDoctor { DoctorId = doctorId });
        }

        _db.Problems.Add(problem);
        await _db.SaveChangesAsync(ct);

        return MapToAdmin(problem);
    }

    public async Task<ProblemAdminDto> UpdateAsync(int id, UpdateProblemRequest request, CancellationToken ct = default)
    {
        var problem = await _db.Problems
            .Include(p => p.Doctors)
            .FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NotFoundException("Problem not found");

        if (request.LabelRu != null) problem.LabelRu = request.LabelRu;
        if (request.LabelTj != null) problem.LabelTj = request.LabelTj;
        if (request.LabelEn != null) problem.LabelEn = request.LabelEn;
        if (request.TargetGender != null) problem.TargetGender = request.TargetGender;
        if (request.IsActive.HasValue) problem.IsActive = request.IsActive.Value;
        if (request.Order.HasValue) problem.Order = request.Order.Value;
        if (request.CategoryId.HasValue) problem.CategoryId = request.CategoryId;

        if (request.DoctorIds != null)
        {
            problem.Doctors.Clear();
            foreach (var doctorId in request.DoctorIds.Distinct())
                problem.Doctors.Add(new ProblemDoctor { DoctorId = doctorId });
        }

        await _db.SaveChangesAsync(ct);
        return MapToAdmin(problem);
    }

    public async Task DeleteAsync(int id, CancellationToken ct = default)
    {
        var problem = await _db.Problems.FirstOrDefaultAsync(p => p.Id == id, ct)
            ?? throw new NotFoundException("Problem not found");

        _db.Problems.Remove(problem);
        await _db.SaveChangesAsync(ct);
    }

    private static ProblemAdminDto MapToAdmin(Problem p) => new(
        p.Id, p.LabelRu, p.LabelTj, p.LabelEn,
        p.TargetGender, p.IsActive, p.Order, p.CategoryId,
        p.Doctors.Select(d => d.DoctorId).ToList()
    );
}
