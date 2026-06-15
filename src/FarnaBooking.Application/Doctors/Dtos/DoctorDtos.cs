using FarnaBooking.Domain.Entities;
using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Application.Doctors.Dtos;

public record DoctorListItem(
    int Id,
    string FullName,
    string Specialty,
    string? PhotoUrl,
    string? BioRu,
    string? BioTj,
    string? BioEn,
    List<ServiceShortDto> Services
);

public record ServiceShortDto(int Id, string NameRu, string NameTj, string NameEn, int DurationMinutes);

public record CreateDoctorRequest(
    string FullName,
    string Specialty,
    string? Phone,
    string? BioRu,
    string? BioTj,
    string? BioEn,
    bool? IsActive,
    WorkingHours? WorkingHours,
    List<int>? ServiceIds
);

public record UpdateDoctorRequest(
    string? FullName,
    string? Specialty,
    string? Phone,
    string? BioRu,
    string? BioTj,
    string? BioEn,
    bool? IsActive,
    WorkingHours? WorkingHours,
    List<int>? ServiceIds
);

public record DoctorDetailsDto(
    int Id,
    string FullName,
    string Specialty,
    string? PhotoUrl,
    string? Phone,
    string? BioRu,
    string? BioTj,
    string? BioEn,
    bool IsActive,
    WorkingHours WorkingHours,
    List<int> ServiceIds
);
