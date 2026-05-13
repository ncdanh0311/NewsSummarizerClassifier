# Generated for the AI News Summarizer & Classifier refactor.

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Article",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(blank=True, max_length=255)),
                ("url", models.URLField(blank=True, max_length=1000)),
                ("original_text", models.TextField()),
                ("summary", models.TextField()),
                (
                    "category",
                    models.CharField(
                        choices=[
                            ("Technology", "Technology"),
                            ("Business", "Business"),
                            ("Sports", "Sports"),
                            ("Politics", "Politics"),
                            ("Health", "Health"),
                            ("Entertainment", "Entertainment"),
                            ("Science", "Science"),
                            ("World", "World"),
                            ("Education", "Education"),
                        ],
                        max_length=32,
                    ),
                ),
                (
                    "sentiment",
                    models.CharField(
                        choices=[("Positive", "Positive"), ("Neutral", "Neutral"), ("Negative", "Negative")],
                        max_length=16,
                    ),
                ),
                ("keywords", models.JSONField(blank=True, default=list)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "user",
                    models.ForeignKey(
                        blank=True,
                        null=True,
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="articles",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "ordering": ["-created_at"],
            },
        ),
        migrations.AddIndex(
            model_name="article",
            index=models.Index(fields=["created_at"], name="articles_ar_created_b5cc75_idx"),
        ),
        migrations.AddIndex(
            model_name="article",
            index=models.Index(fields=["category"], name="articles_ar_categor_d8555e_idx"),
        ),
        migrations.AddIndex(
            model_name="article",
            index=models.Index(fields=["sentiment"], name="articles_ar_sentime_a75bbf_idx"),
        ),
    ]
