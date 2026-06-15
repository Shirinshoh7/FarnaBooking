using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Application.Problems.Dtos;

public record ProblemDto(
    int Id,
    string LabelRu,
    string LabelTj,
    string LabelEn,
    Gender? TargetGender,
    int? CategoryId,
    List<int> DoctorIds
);

public record ProblemAdminDto(
    int Id,
    string LabelRu,
    string LabelTj,
    string LabelEn,
    Gender? TargetGender,
    bool IsActive,
    int Order,
    int? CategoryId,
    List<int> DoctorIds
);

public record CreateProblemRequest(
    string LabelRu,
    string LabelTj,
    string LabelEn,
    Gender? TargetGender,
    bool? IsActive,
    int? Order,
    int? CategoryId,
    List<int>? DoctorIds
);

public record UpdateProblemRequest(
    string? LabelRu,
    string? LabelTj,
    string? LabelEn,
    Gender? TargetGender,
    bool? IsActive,
    int? Order,
    int? CategoryId,
    List<int>? DoctorIds
);
