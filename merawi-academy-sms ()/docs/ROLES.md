# Role & access matrix

Access is enforced in the DATABASE (Row-Level Security). The UI only hides what a role cannot use.

| Data / action                         | Admin | Teacher                | Student        | Parent             | Staff (legacy) |
|---------------------------------------|:-----:|------------------------|----------------|--------------------|----------------|
| Students                              | full  | own classes (read)     | self (read)    | own children (read)| read           |
| Grades, attendance, report remarks    | full  | own classes (read/write)| self (read)   | own children (read)| read           |
| Fees, payments, receipts              | full  | –                      | self (read)    | own children (read)| –              |
| Submit payment proof                  | full  | –                      | self           | own children       | –              |
| Verify / reject payment proof         | yes   | –                      | –              | –                  | –              |
| Materials, announcements              | full  | own classes (write)    | own class (read)| child's class (read)| read          |
| Class schedule                        | full  | own classes (read)     | own class      | child's class      | –              |
| Staff, payroll, transport             | full  | –                      | own route      | –                  | –              |
| User accounts, roles, parent links    | yes   | –                      | –              | –                  | –              |
| Audit log, error log, security check  | yes   | –                      | –              | –                  | –              |
| Notifications                         | own   | own                    | own            | own                | own            |

## Rules enforced by the database
- Sign-up is invite-only; only a CONFIRMED e-mail gets a role.
- Only an administrator can create users or change roles. Nobody can change their own role or delete themselves.
- The last active administrator can never be demoted, deactivated or deleted.
- `teacher_id` only on teacher accounts, `student_id` only on student accounts; parent links only to Parent users.
- The audit log is append-only and readable by administrators only.
- Signed-out visitors have no table access and cannot call any privileged function.

## Verify
1. Apply all migrations in `supabase/migrations` in order.
2. Run `supabase/tests/role_access_tests.sql` in the SQL editor (it rolls back everything it creates).
3. In the app: Admin → Audit & Error Log → **Security check**.
4. Supabase dashboard → Authentication → enable **Confirm email**.
5. If every administrator is ever locked out, re-activate one in the SQL editor:
   `update app_users set active = true, role = 'admin' where email = 'you@example.com';`
