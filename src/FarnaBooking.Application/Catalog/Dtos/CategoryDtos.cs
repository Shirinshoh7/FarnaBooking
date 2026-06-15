namespace FarnaBooking.Application.Catalog.Dtos;

public record CategoryAdminDto(
    int Id,
    string NameRu,
    string NameTj,
    string NameEn,
    string Type,
    bool IsActive,
    int Order
);

public record CreateCategoryRequest(
    string NameRu,
    string NameTj,
    string NameEn,
    string? Type,        // "problem" | "service"
    bool? IsActive,
    int? Order
);

public record UpdateCategoryRequest(
    string? NameRu,
    string? NameTj,
    string? NameEn,
    string? Type,
    bool? IsActive,
    int? Order
);

/// <summary>Замена списка услуг для категории.</summary>
public record SetCategoryServicesRequest(List<int> ServiceIds);

/// <summary>Замена списка проблем для категории.</summary>
public record SetCategoryProblemsRequest(List<int> ProblemIds);
