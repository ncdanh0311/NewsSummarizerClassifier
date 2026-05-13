from django.conf import settings
from django.db import models


class Article(models.Model):
    CATEGORY_CHOICES = [
        ("Technology", "Technology"),
        ("Business", "Business"),
        ("Sports", "Sports"),
        ("Politics", "Politics"),
        ("Health", "Health"),
        ("Entertainment", "Entertainment"),
        ("Science", "Science"),
        ("World", "World"),
        ("Education", "Education"),
    ]

    SENTIMENT_CHOICES = [
        ("Positive", "Positive"),
        ("Neutral", "Neutral"),
        ("Negative", "Negative"),
    ]

    title = models.CharField(max_length=255, blank=True)
    url = models.URLField(max_length=1000, blank=True)
    original_text = models.TextField()
    summary = models.TextField()
    category = models.CharField(max_length=32, choices=CATEGORY_CHOICES)
    sentiment = models.CharField(max_length=16, choices=SENTIMENT_CHOICES)
    keywords = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="articles",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["created_at"]),
            models.Index(fields=["category"]),
            models.Index(fields=["sentiment"]),
        ]

    def __str__(self):
        return self.title or f"Article {self.pk}"
