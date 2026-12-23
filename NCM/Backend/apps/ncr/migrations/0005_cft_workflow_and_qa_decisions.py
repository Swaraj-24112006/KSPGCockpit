import django.db.models.deletion
import django.utils.timezone
from django.db import migrations, models


def migrate_ncr_roles_to_four(apps, schema_editor):
    role_map = {
        "plant_manager": "ncm_coordinator",
        "line_operator": "scanner",
        "mfg_engineer": "cft_member",
        "design_engineer": "cft_member",
        "qa_lead": "qa",
    }
    CftMessage = apps.get_model("ncr", "CftMessage")
    for old_role, new_role in role_map.items():
        CftMessage.objects.filter(role=old_role).update(role=new_role)

    GateEvent = apps.get_model("ncr", "GateEvent")
    for old_role, new_role in role_map.items():
        GateEvent.objects.filter(actor_role=old_role).update(actor_role=new_role)


class Migration(migrations.Migration):

    dependencies = [
        ("ncr", "0004_ncmitem_idx_ncm_plant_updated_id_and_more"),
    ]

    operations = [
        migrations.AlterField(
            model_name="ncmitem",
            name="status",
            field=models.CharField(
                choices=[
                    ("inward_logged", "Inward Logged"),
                    ("inspection_active", "Inspection Active"),
                    ("cft_in_review", "CFT In Review"),
                    ("pending_qa_signoff", "Pending QA Sign-off"),
                    ("qa_approved", "QA Approved"),
                    ("qa_hold", "QA Hold"),
                    ("qa_rejected", "QA Rejected"),
                    ("cleared_and_issued", "Cleared & Issued"),
                ],
                db_index=True,
                default="inward_logged",
                max_length=32,
            ),
        ),
        migrations.AlterField(
            model_name="cftmessage",
            name="role",
            field=models.CharField(
                choices=[
                    ("ncm_coordinator", "NCM Coordinator"),
                    ("scanner", "Scanner"),
                    ("cft_member", "CFT Member"),
                    ("qa", "QA"),
                ],
                max_length=32,
            ),
        ),
        migrations.AddField(
            model_name="qualitysignoff",
            name="decision",
            field=models.CharField(
                choices=[
                    ("approve", "Approve"),
                    ("reject", "Reject"),
                    ("hold", "Hold"),
                    ("return_to_cft", "Return to CFT"),
                ],
                default="approve",
                max_length=24,
            ),
        ),
        migrations.AddField(
            model_name="qualitysignoff",
            name="decision_history",
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AddField(
            model_name="qualitysignoff",
            name="qa_remarks",
            field=models.TextField(blank=True, default=""),
        ),
        migrations.AddField(
            model_name="qualitysignoff",
            name="reviewed_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="qualitysignoff",
            name="reviewed_by",
            field=models.CharField(blank=True, default="", max_length=150),
        ),
        migrations.AddField(
            model_name="qualitysignoff",
            name="reviewed_by_id",
            field=models.IntegerField(db_index=True, default=0),
        ),
        migrations.CreateModel(
            name="NcmCftAssignment",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("user_id", models.IntegerField(db_index=True)),
                ("username", models.CharField(max_length=150)),
                ("full_name", models.CharField(blank=True, default="", max_length=200)),
                ("department", models.CharField(blank=True, default="", max_length=128)),
                ("assigned_by_id", models.IntegerField(db_index=True, default=0)),
                ("assigned_by_username", models.CharField(blank=True, default="", max_length=150)),
                ("active", models.BooleanField(db_index=True, default=True)),
                ("assigned_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "ncr_item",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="cft_assignments",
                        to="ncr.ncmitem",
                    ),
                ),
            ],
            options={
                "db_table": "ncm_cft_assignments",
                "ordering": ["id"],
                "constraints": [
                    models.UniqueConstraint(
                        fields=("ncr_item", "user_id"),
                        name="uniq_cft_assignment_per_item_user",
                    )
                ],
            },
        ),
        migrations.CreateModel(
            name="NcmCftMeeting",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("meeting_date", models.DateTimeField(default=django.utils.timezone.now)),
                ("attendees", models.TextField(blank=True, default="")),
                ("observations", models.TextField(blank=True, default="")),
                ("root_cause", models.TextField(blank=True, default="")),
                (
                    "recommendation",
                    models.CharField(
                        blank=True,
                        choices=[
                            ("rework", "Rework"),
                            ("scrap", "Scrap"),
                            ("return_to_process", "Return to Process"),
                            ("return_to_vendor", "Return to Vendor"),
                        ],
                        default="",
                        max_length=32,
                    ),
                ),
                ("meeting_notes", models.TextField(blank=True, default="")),
                ("recorded_by_id", models.IntegerField(db_index=True, default=0)),
                ("recorded_by_username", models.CharField(blank=True, default="", max_length=150)),
                ("submitted_to_qa_at", models.DateTimeField(blank=True, null=True)),
                ("submitted_by_id", models.IntegerField(blank=True, null=True)),
                ("submitted_by_username", models.CharField(blank=True, default="", max_length=150)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "ncr_item",
                    models.OneToOneField(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="cft_meeting",
                        to="ncr.ncmitem",
                    ),
                ),
            ],
            options={
                "db_table": "ncm_cft_meetings",
            },
        ),
        migrations.CreateModel(
            name="NcmCftActionItem",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=255)),
                ("description", models.TextField(blank=True, default="")),
                ("owner_name", models.CharField(blank=True, default="", max_length=150)),
                ("due_date", models.DateField(blank=True, null=True)),
                (
                    "status",
                    models.CharField(
                        choices=[
                            ("open", "Open"),
                            ("in_progress", "In Progress"),
                            ("completed", "Completed"),
                        ],
                        db_index=True,
                        default="open",
                        max_length=24,
                    ),
                ),
                ("completion_notes", models.TextField(blank=True, default="")),
                ("created_by_id", models.IntegerField(db_index=True, default=0)),
                ("created_by_username", models.CharField(blank=True, default="", max_length=150)),
                ("active", models.BooleanField(db_index=True, default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                (
                    "ncr_item",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="cft_action_items",
                        to="ncr.ncmitem",
                    ),
                ),
            ],
            options={
                "db_table": "ncm_cft_action_items",
                "ordering": ["id"],
            },
        ),
        migrations.CreateModel(
            name="NcmCftEvidence",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=255)),
                ("notes", models.TextField(blank=True, default="")),
                ("file_name", models.CharField(max_length=255)),
                ("content_type", models.CharField(blank=True, default="application/octet-stream", max_length=128)),
                ("byte_size", models.PositiveIntegerField(default=0)),
                ("sha256", models.CharField(blank=True, default="", max_length=64)),
                ("storage_key", models.CharField(max_length=512, unique=True)),
                ("uploaded_by_id", models.IntegerField(db_index=True, default=0)),
                ("uploaded_by_username", models.CharField(blank=True, default="", max_length=150)),
                ("active", models.BooleanField(db_index=True, default=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "ncr_item",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="cft_evidence",
                        to="ncr.ncmitem",
                    ),
                ),
            ],
            options={
                "db_table": "ncm_cft_evidence",
                "ordering": ["id"],
            },
        ),
        migrations.RunPython(migrate_ncr_roles_to_four, migrations.RunPython.noop),
    ]
