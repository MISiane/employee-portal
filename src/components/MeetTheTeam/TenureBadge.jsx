// Flat brand ladder for tenure ranks: a pill whose intensity encodes seniority.
// Text only, no emoji, no gradient — matches the portal's flat brand style.
export const getTenureRank = (years, months) => {
  const totalMonths = (years || 0) * 12 + (months || 0);

  if (totalMonths >= 120) {
    return { title: "Cornerstone", bgClass: "bg-brand-900", textClass: "text-white" };
  }
  if (totalMonths >= 60) {
    return { title: "Pillar", bgClass: "bg-brand-700", textClass: "text-white" };
  }
  if (totalMonths >= 36) {
    return { title: "Veteran", bgClass: "bg-brand-600", textClass: "text-white" };
  }
  if (totalMonths >= 12) {
    return { title: "Expert", bgClass: "bg-brand-200", textClass: "text-brand-700" };
  }
  if (totalMonths >= 6) {
    return { title: "Rising Star", bgClass: "bg-brand-100", textClass: "text-brand-700" };
  }
  if (totalMonths >= 3) {
    return { title: "Apprentice", bgClass: "bg-brand-50", textClass: "text-brand-700" };
  }
  return { title: "Rookie", bgClass: "bg-gray-100", textClass: "text-gray-600" };
};

export const TenureBadge = ({ employee }) => {
  if (!employee?.hire_date || !employee.tenure || employee.tenure === "Not specified") {
    return null;
  }
  const rank = getTenureRank(employee.years_at_company, employee.months_at_company);
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${rank.bgClass} ${rank.textClass}`}
    >
      {rank.title}
    </span>
  );
};

export default TenureBadge;
