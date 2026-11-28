import { EmployeeDirectoryGrid } from "../components/employee-directory-grid";

export default function EmployeesPage() {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">Directory</h2>
          <p className="text-xs text-muted">
            Sort, filter, pin, hide columns, and select rows for bulk actions.
          </p>
        </div>
      </div>
      <EmployeeDirectoryGrid />
    </div>
  );
}
