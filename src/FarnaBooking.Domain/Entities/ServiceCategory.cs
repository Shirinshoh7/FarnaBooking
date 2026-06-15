using FarnaBooking.Domain.Enums;

namespace FarnaBooking.Domain.Entities;

public class ServiceCategory
{
    public int Id { get; set; }
    public string NameRu { get; set; } = string.Empty;
    public string NameTj { get; set; } = string.Empty;
    public string NameEn { get; set; } = string.Empty;
    public string Type { get; set; } = "problem"; // "problem" | "service"
    public bool IsActive { get; set; } = true;
    public int Order { get; set; } = 0;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Problem> Problems { get; set; } = new List<Problem>();
    public ICollection<ServiceCategoryMap> Services { get; set; } = new List<ServiceCategoryMap>();
}

public class Problem
{
    public int Id { get; set; }
    public string LabelRu { get; set; } = string.Empty;
    public string LabelTj { get; set; } = string.Empty;
    public string LabelEn { get; set; } = string.Empty;
    public Gender? TargetGender { get; set; }
    public bool IsActive { get; set; } = true;
    public int Order { get; set; } = 0;
    public int? CategoryId { get; set; }
    public ServiceCategory? Category { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<ProblemDoctor> Doctors { get; set; } = new List<ProblemDoctor>();
}

// Связующие таблицы (Many-to-Many)

public class ProblemDoctor
{
    public int ProblemId { get; set; }
    public Problem Problem { get; set; } = null!;
    public int DoctorId { get; set; }
    public Doctor Doctor { get; set; } = null!;
}

public class DoctorService
{
    public int DoctorId { get; set; }
    public Doctor Doctor { get; set; } = null!;
    public int ServiceId { get; set; }
    public Service Service { get; set; } = null!;
}

public class ServiceCategoryMap
{
    public int ServiceId { get; set; }
    public Service Service { get; set; } = null!;
    public int CategoryId { get; set; }
    public ServiceCategory Category { get; set; } = null!;
}
