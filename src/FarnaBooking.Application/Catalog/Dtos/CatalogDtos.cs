using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Application.Catalog.Dtos;

public record CategoryDto(int Id, string NameRu, string NameTj, string NameEn, string Type);

public record ServiceListItem(
    int Id,
    string NameRu,
    string NameTj,
    string NameEn,
    int DurationMinutes,
    Gender? TargetGender,
    List<int> CategoryIds
);

public record ServiceDetailsDto(
    int Id,
    string NameRu,
    string NameTj,
    string NameEn,
    int DurationMinutes,
    Gender? TargetGender,
    bool IsActive,
    List<int> CategoryIds,
    List<int> DoctorIds
);

public record CreateServiceRequest(
    string NameRu,
    string NameTj,
    string NameEn,
    int? DurationMinutes,
    Gender? TargetGender,
    bool? IsActive,
    List<int>? CategoryIds,
    List<int>? DoctorIds
);

public record UpdateServiceRequest(
    string? NameRu,
    string? NameTj,
    string? NameEn,
    int? DurationMinutes,
    Gender? TargetGender,
    bool? IsActive,
    List<int>? CategoryIds,
    List<int>? DoctorIds
);

