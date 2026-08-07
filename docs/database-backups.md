# Automated Database Backups

## Supabase Managed Backups

For production, use a paid Supabase plan with Point-in-Time Recovery enabled. Confirm:

- Daily backups are active.
- PITR retention matches the business recovery objective.
- Storage bucket contents are included in the backup/retention strategy.
- Restore access is limited to owner/admin accounts.

## Supplemental Logical Backup

Schedule a daily logical export from a trusted CI runner or secure server:

```bash
pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges --file="jay-docs-$(date +%F).dump"
```

Store backups in encrypted object storage with lifecycle retention:

- Daily backups: 14 days
- Weekly backups: 8 weeks
- Monthly backups: 12 months

## Restore Drill

Run a quarterly restore test into a non-production Supabase project:

1. Restore the latest backup.
2. Validate core tables, RLS policies and storage bucket metadata.
3. Run smoke tests for admin login, portal login, document upload and form submission.
4. Record restore time and any manual steps.
