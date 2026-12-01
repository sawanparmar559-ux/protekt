from django.db import models
from django.contrib.auth.models import AbstractUser
# Create your models here.

# yaha models register krne pdte h 

class User(AbstractUser):
    first_name = models.CharField(max_length=30,blank= True)
    last_name = models.CharField(max_length=30 , blank= True)
    date_of_birth = models.DateField(null=True, blank=True)
    phone_number = models.CharField(max_length=15, blank=True)
    email = models.EmailField(unique=True)
    


