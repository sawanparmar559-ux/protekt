from django.test import TestCase

from .serializers import RegisterSerializer


class RegisterValidationTests(TestCase):
    def test_weak_password_and_bad_phone_rejected(self):
        serializer = RegisterSerializer(data={
            'username': 'testuser',
            'email': 'test@example.com',
            'password': '123',
            'date_of_birth': '2000-01-01',
            'phone_number': 'abc',
        })

        self.assertFalse(serializer.is_valid())
        self.assertIn('password', serializer.errors)
        self.assertIn('phone_number', serializer.errors)

    def test_blank_phone_number_allowed(self):
        serializer = RegisterSerializer(data={
            'username': 'nophoneuser',
            'email': 'nophone@example.com',
            'password': 'StrongPassword123!',
            'date_of_birth': '2000-01-01',
            'phone_number': '',
        })

        self.assertTrue(serializer.is_valid(), serializer.errors)

    def test_invalid_prefix_phone_number_rejected(self):
        serializer = RegisterSerializer(data={
            'username': 'badprefixuser',
            'email': 'badprefix@example.com',
            'password': 'StrongPassword123!',
            'date_of_birth': '2000-01-01',
            'phone_number': '0000000000',
        })

        self.assertFalse(serializer.is_valid())
        self.assertIn('phone_number', serializer.errors)
