from datetime import date
import re
from django.contrib.auth.password_validation import validate_password as django_validate_password

from rest_framework import serializers

from .models import User

# ye serializer user ko register krne k liye use hoga,serializer ka kaam hota h data ko json me convert krna aur vice versa

class RegisterSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            'username',
            'email',
            'password',
            'first_name',
            'last_name',
            'date_of_birth',
            'phone_number',
        )
        extra_kwargs = {
            'password': {'write_only': True},
            'date_of_birth': {'required': True, 'allow_null': False},
        }

    def validate_date_of_birth(self, value):
        today = date.today()
        age = today.year - value.year - (
            (today.month, today.day) < (value.month, value.day)
        )
        if age < 18:
            raise serializers.ValidationError(
                "You must be at least 18 years old to register."
            )
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)
    
    def validate_password(self, value):
        django_validate_password(value)
        return value
    
    def validate_phone_number(self, value):
        if not value:
            return value
        if not re.fullmatch(r'[6-9]\d{9}', value):
            raise serializers.ValidationError(
                "Enter a valid 10-digit mobile number."
            )
        return value