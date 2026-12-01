from datetime import date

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