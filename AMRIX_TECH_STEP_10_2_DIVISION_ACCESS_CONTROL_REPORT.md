# AMRIX Tech — Step 10.2: Division-Level Access Control Design Report

**Date:** 2026-12-20  
**Scope:** Architecture review and design for division-level data isolation across AMRIX Tech's 5 divisions.  
**Status:** **WARNING (Formally Documented Launch Limitation — Schema Change Awaiting Approval)**

> [!IMPORTANT]
> No database schema changes, migrations, or `prisma db push` commands were executed. Division-level RBAC requires a schema addition and therefore awaits explicit owner approval.

---

## 1. Architecture Review of Current Schema (`backend/prisma/schema.prisma`)

The 5 seeded divisions are:
1. `web-mobile` — Web & Mobile Development
2. `personal-software` — Personal Software Solutions
3. `automation` — Automation Solutions
4. `smart-home` — Smart Home & Connected Living
5. `ai-intelligent` — AI & Intelligent Solutions

| Model | Division Relation Today | Ownership / Staff Relation Today |
|---|---|---|
| `User` | **None** (no `UserDivision` table) | `roles: UserRole[]` |
| `Service` | `divisionId` FK → `Division` | Public catalog |
| `Product` | `divisionId` FK → `Division` | Public catalog |
| `Inquiry` | `divisionSlug String?` (plain string, not FK) | `userId String?` (customer) |
| `Project` | **None** | `customerId`, `managerId` |
| `SupportTicket` | **None** | `customerId`, `assigneeId` |
| `Order` | **None** (indirect via `OrderItem -> Product.divisionId`) | `customerId` |

**Finding:** The current Prisma schema **cannot** enforce division-level access control without adding at least a `UserDivision` mapping table and linking `Project` / `Inquiry` to `Division`.

---

## 2. Proposed Division-Level Access Control Design (For Approval)

### 2.1 User-to-Division Mapping (Multi-Division Support)
A staff member (e.g., a Project Manager or Support Lead) may work across one or multiple divisions. A join table supports both single-division and multi-division assignments cleanly:

```prisma
model UserDivision {
  userId     String
  divisionId String
  assignedAt DateTime @default(now())

  user     User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  division Division @relation(fields: [divisionId], references: [id], onDelete: Cascade)

  @@id([userId, divisionId])
  @@index([divisionId])
}
```

### 2.2 Resource-to-Division Mapping
Add nullable `divisionId` foreign keys (nullable for backward compatibility with existing records and general inquiries):

- `Project`: add `divisionId String?` (`@relation(fields: [divisionId], references: [id], onDelete: SetNull)`) + `@@index([divisionId])`
- `Inquiry`: add `divisionId String?` (resolved from `divisionSlug` on creation) + `@@index([divisionId])`
- `SupportTicket`: optional `divisionId String?` if support queues are later split by division.

### 2.3 Access Policy Matrix

| Role | Default Division Access | Cross-Division Access |
|---|---|---|
| `super-administrator` | All divisions | Allowed (unrestricted) |
| `administrator` | All divisions | Allowed (platform operations) |
| `project-manager` | Assigned `UserDivision` + explicit `managerId` | **Denied** (`403`) |
| `support-staff` | Assigned `UserDivision` or `assigneeId` (if enabled) | **Denied** (`403`) |
| `content-manager` | Assigned `UserDivision` for products/services (future) | **Denied** (`403`) |
| `developer` | Assigned `UserDivision` for releases/products (future) | **Denied** (`403`) |
| `customer` | Resource ownership only (`customerId === user.id`) | N/A (not division-scoped) |

### 2.4 Guard & Service Enforcement (Once Schema Approved)
1. Hydrate `divisionIds: string[]` inside `AuthRbacGuard` alongside `roles` and `permissions`.
2. Add a helper `assertDivisionAccess(user, resourceDivisionId)` in a shared RBAC helper:
   - Allow `super-administrator` and `administrator`.
   - Allow if `resourceDivisionId && user.divisionIds.includes(resourceDivisionId)`.
   - Default-deny (`403 Forbidden`) for staff lacking assignment.
3. Add a `super-administrator`-only endpoint `PATCH /api/v1/admin/users/:id/divisions` with audit logging.

---

## 3. Impact on Existing Records & Migration Safety

- Current live database counts (from Step 9.8): `Division: 5`, `User: 0`, `Project: 0`, `Inquiry: 0`, `SupportTicket: 0`.
- All proposed additions are **additive and nullable**, so existing records require zero destructive backfill and zero downtime.
- **No migration file has been generated or applied** pending explicit approval.

---

## 4. Interim Launch Control (Alternative Accepted Until Approved)

For initial commercial launch with a small core team:
- **Projects:** `ProjectsController` strictly enforces `managerId === user.id` for `project-manager` and `customerId === user.id` for customers.
- **Support tickets:** `SupportController` restricts customer replies to `customerId === user.id` and staff routes to `support-staff` + `support:manage:tickets`.
- **Inquiries:** `InquiriesController` restricts staff listing/quoting to `project-manager`/`administrator` with `projects:manage:assigned`, and quotation acceptance to the owning customer.
- **Admin:** All administrative endpoints require `administrator` or `super-administrator` with explicit `@RequirePermissions(...)`.

This avoids cross-customer data leakage today, while formally documenting **multi-division staff isolation** as a deferred post-launch schema enhancement (recommended before onboarding division-isolated staff teams).
