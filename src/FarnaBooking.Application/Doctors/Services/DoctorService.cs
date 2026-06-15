using FarnaBooking.Application.Common.Exceptions;
using FarnaBooking.Application.Common.Interfaces;
using FarnaBooking.Application.Doctors.Dtos;
using FarnaBooking.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using DoctorServiceLink = FarnaBooking.Domain.Entities.DoctorService;

namespace FarnaBooking.Application.Doctors.Services;

public interface IDoctorService
{
    /// <summary>Публичный список активных врачей с их услугами.</summary>
    Task<List<DoctorListItem>> GetActiveDoctorsAsync(CancellationToken ct = default);

    /// <summary>Полный список врачей (включая неактивных) для админки.</summary>
    Task<List<DoctorDetailsDto>> GetAllForAdminAsync(CancellationToken ct = default);

    Task<DoctorDetailsDto> CreateAsync(CreateDoctorRequest request, CancellationToken ct = default);
    Task<DoctorDetailsDto> UpdateAsync(int id, UpdateDoctorRequest request, CancellationToken ct = default);
    Task<string> UploadPhotoAsync(int id, byte[] content, string fileName, string contentType, CancellationToken ct = default);

    /// <summary>Мягкое удаление врача.</summary>
    Task SoftDeleteAsync(int id, CancellationToken ct = default);
}

public class DoctorService : IDoctorService
{
    private readonly IAppDbContext _db;
    private readonly IFileStorage _files;

    public DoctorService(IAppDbContext db, IFileStorage files)
    {
        _db = db;
        _files = files;
    }

    public async Task<List<DoctorListItem>> GetActiveDoctorsAsync(CancellationToken ct = default)
    {
        var doctors = await _db.Doctors
            .Where(d => d.IsActive && d.DeletedAt == null)
            .OrderBy(d => d.FullName)
            .Include(d => d.Services).ThenInclude(ds => ds.Service)
            .ToListAsync(ct);

        return doctors.Select(d => new DoctorListItem(
            d.Id,
            d.FullName,
            d.Specialty,
            d.PhotoUrl,
            d.BioRu,
            d.BioTj,
            d.BioEn,
            d.Services
                .Select(ds => ds.Service)
                .Where(s => s.IsActive)
                .Select(s => new ServiceShortDto(s.Id, s.NameRu, s.NameTj, s.NameEn, s.DurationMinutes))
                .ToList()
        )).ToList();
    }

    public async Task<List<DoctorDetailsDto>> GetAllForAdminAsync(CancellationToken ct = default)
    {
        var doctors = await _db.Doctors
            .Where(d => d.DeletedAt == null)
            .OrderBy(d => d.FullName)
            .Include(d => d.Services)
            .ToListAsync(ct);

        return doctors.Select(MapToDetails).ToList();
    }

    public async Task<DoctorDetailsDto> CreateAsync(CreateDoctorRequest request, CancellationToken ct = default)
    {
        var doctor = new Doctor
        {
            FullName = request.FullName,
            Specialty = request.Specialty,
            Phone = request.Phone,
            BioRu = request.BioRu,
            BioTj = request.BioTj,
            BioEn = request.BioEn,
            IsActive = request.IsActive ?? true,
            WorkingHours = request.WorkingHours ?? WorkingHours.Default()
        };

        if (request.ServiceIds is { Count: > 0 })
        {
            foreach (var serviceId in request.ServiceIds.Distinct())
                doctor.Services.Add(new DoctorServiceLink { ServiceId = serviceId });
        }

        _db.Doctors.Add(doctor);
        await _db.SaveChangesAsync(ct);

        return MapToDetails(doctor);
    }

    public async Task<DoctorDetailsDto> UpdateAsync(int id, UpdateDoctorRequest request, CancellationToken ct = default)
    {
        var doctor = await _db.Doctors
            .Include(d => d.Services)
            .FirstOrDefaultAsync(d => d.Id == id, ct)
            ?? throw new NotFoundException("Doctor not found");

        if (request.FullName != null) doctor.FullName = request.FullName;
        if (request.Specialty != null) doctor.Specialty = request.Specialty;
        if (request.Phone != null) doctor.Phone = request.Phone;
        if (request.BioRu != null) doctor.BioRu = request.BioRu;
        if (request.BioTj != null) doctor.BioTj = request.BioTj;
        if (request.BioEn != null) doctor.BioEn = request.BioEn;
        if (request.IsActive.HasValue) doctor.IsActive = request.IsActive.Value;
        if (request.WorkingHours != null) doctor.WorkingHours = request.WorkingHours;

        if (request.ServiceIds != null)
        {
            // Полная замена списка услуг
            doctor.Services.Clear();
            foreach (var serviceId in request.ServiceIds.Distinct())
                doctor.Services.Add(new DoctorServiceLink { ServiceId = serviceId });
        }

        await _db.SaveChangesAsync(ct);
        return MapToDetails(doctor);
    }

    public async Task<string> UploadPhotoAsync(int id, byte[] content, string fileName, string contentType, CancellationToken ct = default)
    {
        var doctor = await _db.Doctors.FirstOrDefaultAsync(d => d.Id == id, ct)
            ?? throw new NotFoundException("Doctor not found");

        var url = await _files.SaveAsync(content, fileName, contentType, ct);
        doctor.PhotoUrl = url;
        await _db.SaveChangesAsync(ct);

        return url;
    }

    public async Task SoftDeleteAsync(int id, CancellationToken ct = default)
    {
        var doctor = await _db.Doctors.FirstOrDefaultAsync(d => d.Id == id, ct)
            ?? throw new NotFoundException("Doctor not found");

        doctor.DeletedAt = DateTime.UtcNow;
        doctor.IsActive = false;
        await _db.SaveChangesAsync(ct);
    }

    private static DoctorDetailsDto MapToDetails(Doctor d) => new(
        d.Id, d.FullName, d.Specialty, d.PhotoUrl, d.Phone,
        d.BioRu, d.BioTj, d.BioEn, d.IsActive, d.WorkingHours,
        d.Services.Select(s => s.ServiceId).ToList()
    );
}
