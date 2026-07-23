# Generated migration for adding created_by field for RBAC

from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0009_add_token_expiry_fields'),
    ]

    operations = [
        migrations.AddField(
            model_name='dbrecord',
            name='created_by',
            field=models.ForeignKey(blank=True, help_text='User who created this record', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='dbrecord_created_by', to=settings.AUTH_USER_MODEL),
        ),
        migrations.AddField(
            model_name='lead',
            name='created_by',
            field=models.ForeignKey(blank=True, help_text='User who created this lead', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='lead_created_by', to=settings.AUTH_USER_MODEL),
        ),
        migrations.AddField(
            model_name='opportunity',
            name='created_by',
            field=models.ForeignKey(blank=True, help_text='User who created this opportunity', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='opportunity_created_by', to=settings.AUTH_USER_MODEL),
        ),
        migrations.AddField(
            model_name='outreachpipeline',
            name='created_by',
            field=models.ForeignKey(blank=True, help_text='User who created this outreach', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='outreach_created_by', to=settings.AUTH_USER_MODEL),
        ),
        migrations.AddField(
            model_name='followup',
            name='created_by',
            field=models.ForeignKey(blank=True, help_text='User who created this follow-up', null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='followup_created_by', to=settings.AUTH_USER_MODEL),
        ),
    ]
