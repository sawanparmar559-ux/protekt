from django.db import models
from django.conf import settings
from django.utils import timezone
from django.core.validators import MinValueValidator, MaxValueValidator

class Category(models.Model):
    name = models.CharField(max_length=100, unique=True)
    slug = models.SlugField(max_length=100, unique=True)

    class Meta:
      verbose_name_plural = 'Categories'  
    
    def __str__(self):
        return self.name


class Product(models.Model):
    category = models.ForeignKey(Category, on_delete=models.PROTECT)
    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=100, unique=True)
    description = models.TextField()
    image = models.ImageField(upload_to='products/', blank=True, null=True)
    material = models.CharField(
        max_length=20,
        choices=[
            ('latex', 'Latex'),
            ('non_latex', 'Non-Latex')
        ]
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name


class ProductVariant(models.Model):
    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name='variants')
    pack_size = models.PositiveIntegerField(
        choices=[
            (1, '1 piece'),
            (3, '3 pieces'),
            (6, '6 pieces'),
            (12, '12 pieces'),
            (24, '24 pieces')
        ]
    )
    
    

    price = models.DecimalField(max_digits=8, decimal_places=2)
    stock = models.PositiveIntegerField()
    sku = models.CharField(max_length=50, unique=True)
    expiry_date = models.DateField(null=True, blank=True)
    
    class Meta:
        unique_together = ('product', 'pack_size')
    
    
    @property
    def is_expired(self):
        return self.expiry_date is not None and self.expiry_date < timezone.localdate()

    def __str__(self):     
      return f"{self.product.name} - {self.pack_size} pieces"
  
class Review(models.Model):
    product = models.ForeignKey('Product', related_name='reviews', on_delete=models.CASCADE)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    comment = models.TextField(blank=True, max_length=1000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        constraints = [
            models.UniqueConstraint(
                fields=['product', 'user'],
                name='one_review_per_user_per_product',
            )
        ]
        
    def __str__(self):
        return f"{self.product.name} - {self.rating}★"    