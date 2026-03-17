#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime, timedelta
import uuid

class NectarAPITester:
    def __init__(self, base_url="https://event-platform-v1.preview.emergentagent.com"):
        self.base_url = base_url
        self.attendee_token = None
        self.organizer_token = None
        self.attendee_user = None
        self.organizer_user = None
        self.tests_run = 0
        self.tests_passed = 0
        self.created_events = []
        
        # Create unique test data
        timestamp = datetime.now().strftime('%H%M%S')
        self.test_attendee = {
            "email": f"attendee_{timestamp}@test.com",
            "password": "TestPass123!",
            "name": "Test Attendee",
            "role": "attendee"
        }
        self.test_organizer = {
            "email": f"organizer_{timestamp}@test.com", 
            "password": "TestPass123!",
            "name": "Test Organizer",
            "role": "organizer"
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, description=""):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        if headers is None:
            headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        if description:
            print(f"   {description}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                if response.status_code != 204:  # Not No Content
                    try:
                        resp_json = response.json()
                        if isinstance(resp_json, dict) and 'message' in resp_json:
                            print(f"   Message: {resp_json['message']}")
                        return True, resp_json
                    except:
                        return True, {}
                return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_detail = response.json()
                    print(f"   Error: {error_detail}")
                except:
                    print(f"   Response: {response.text[:200]}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test GET /api/ endpoint"""
        return self.run_test(
            "Root API Endpoint", 
            "GET", 
            "api/", 
            200,
            description="Check if API is responding"
        )

    def test_health_endpoint(self):
        """Test GET /api/health endpoint"""
        return self.run_test(
            "Health Check Endpoint",
            "GET", 
            "api/health", 
            200,
            description="Check API health status"
        )

    def test_attendee_registration(self):
        """Test POST /api/auth/register for attendee"""
        success, response = self.run_test(
            "Attendee Registration",
            "POST",
            "api/auth/register",
            200,
            data=self.test_attendee,
            description="Register a new attendee user"
        )
        if success and 'token' in response and 'user' in response:
            self.attendee_token = response['token']
            self.attendee_user = response['user']
            print(f"   Attendee ID: {self.attendee_user['id']}")
        return success

    def test_organizer_registration(self):
        """Test POST /api/auth/register for organizer"""
        success, response = self.run_test(
            "Organizer Registration",
            "POST", 
            "api/auth/register",
            200,
            data=self.test_organizer,
            description="Register a new organizer user"
        )
        if success and 'token' in response and 'user' in response:
            self.organizer_token = response['token']
            self.organizer_user = response['user']
            print(f"   Organizer ID: {self.organizer_user['id']}")
        return success

    def test_attendee_login(self):
        """Test POST /api/auth/login for attendee"""
        login_data = {
            "email": self.test_attendee["email"],
            "password": self.test_attendee["password"]
        }
        success, response = self.run_test(
            "Attendee Login",
            "POST",
            "api/auth/login", 
            200,
            data=login_data,
            description="Login with attendee credentials"
        )
        if success and 'token' in response:
            print(f"   Login successful for {response['user']['name']}")
        return success

    def test_organizer_login(self):
        """Test POST /api/auth/login for organizer"""
        login_data = {
            "email": self.test_organizer["email"],
            "password": self.test_organizer["password"]
        }
        success, response = self.run_test(
            "Organizer Login",
            "POST",
            "api/auth/login",
            200, 
            data=login_data,
            description="Login with organizer credentials"
        )
        if success and 'token' in response:
            print(f"   Login successful for {response['user']['name']}")
        return success

    def test_invalid_login(self):
        """Test POST /api/auth/login with invalid credentials"""
        invalid_data = {
            "email": "nonexistent@test.com",
            "password": "wrongpassword"
        }
        return self.run_test(
            "Invalid Login",
            "POST",
            "api/auth/login",
            401,
            data=invalid_data,
            description="Test login with invalid credentials"
        )

    def test_get_attendee_profile(self):
        """Test GET /api/auth/me for attendee"""
        if not self.attendee_token:
            print("❌ Skipped - No attendee token available")
            return False
            
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.attendee_token}'
        }
        success, response = self.run_test(
            "Get Attendee Profile",
            "GET",
            "api/auth/me",
            200,
            headers=headers,
            description="Get current attendee user info"
        )
        if success:
            print(f"   Profile: {response.get('name')} ({response.get('role')})")
        return success

    def test_get_organizer_profile(self):
        """Test GET /api/auth/me for organizer"""
        if not self.organizer_token:
            print("❌ Skipped - No organizer token available")
            return False
            
        headers = {
            'Content-Type': 'application/json', 
            'Authorization': f'Bearer {self.organizer_token}'
        }
        success, response = self.run_test(
            "Get Organizer Profile",
            "GET",
            "api/auth/me", 
            200,
            headers=headers,
            description="Get current organizer user info"
        )
        if success:
            print(f"   Profile: {response.get('name')} ({response.get('role')})")
        return success

    def test_unauthorized_access(self):
        """Test GET /api/auth/me without token"""
        return self.run_test(
            "Unauthorized Access",
            "GET",
            "api/auth/me",
            401,
            description="Test accessing protected endpoint without token"
        )

    def test_list_events_public(self):
        """Test GET /api/events (public access)"""
        success, response = self.run_test(
            "List Events (Public)",
            "GET",
            "api/events",
            200,
            description="Get all events (public endpoint)"
        )
        if success and isinstance(response, list):
            print(f"   Found {len(response)} events")
        return success

    def test_create_event_as_organizer(self):
        """Test POST /api/events as organizer"""
        if not self.organizer_token:
            print("❌ Skipped - No organizer token available")
            return False
            
        event_data = {
            "title": f"Test Event {datetime.now().strftime('%H%M%S')}",
            "description": "This is a test event created by automated testing",
            "date": (datetime.now() + timedelta(days=7)).strftime('%Y-%m-%dT%H:%M:%S'),
            "location": "123 Test Street, Test City, TC 12345",
            "location_type": "physical",
            "capacity": 100,
            "price": 25.99
        }
        
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.organizer_token}'
        }
        
        success, response = self.run_test(
            "Create Event (Organizer)",
            "POST",
            "api/events",
            200,
            data=event_data,
            headers=headers,
            description="Create event as organizer user"
        )
        if success and 'id' in response:
            self.created_events.append(response['id'])
            print(f"   Created event: {response.get('title')} (ID: {response['id']})")
        return success

    def test_create_event_as_attendee(self):
        """Test POST /api/events as attendee (should fail)"""
        if not self.attendee_token:
            print("❌ Skipped - No attendee token available")
            return False
            
        event_data = {
            "title": "Unauthorized Event",
            "description": "This should fail",
            "date": (datetime.now() + timedelta(days=7)).strftime('%Y-%m-%dT%H:%M:%S'),
            "location": "Should not work",
            "capacity": 50,
            "price": 10.00
        }
        
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.attendee_token}'
        }
        
        return self.run_test(
            "Create Event (Attendee - Should Fail)",
            "POST", 
            "api/events",
            403,
            data=event_data,
            headers=headers,
            description="Attempt to create event as attendee (should be forbidden)"
        )

    def test_create_event_unauthorized(self):
        """Test POST /api/events without authentication"""
        event_data = {
            "title": "Unauthorized Event",
            "description": "This should fail",
            "date": (datetime.now() + timedelta(days=7)).strftime('%Y-%m-%dT%H:%M:%S'),
            "location": "Should not work",
            "capacity": 50,
            "price": 10.00
        }
        
        return self.run_test(
            "Create Event (No Auth - Should Fail)",
            "POST",
            "api/events", 
            401,
            data=event_data,
            description="Attempt to create event without authentication"
        )

    def test_get_single_event(self):
        """Test GET /api/events/{event_id}"""
        if not self.created_events:
            print("❌ Skipped - No events created to test")
            return False
            
        event_id = self.created_events[0]
        success, response = self.run_test(
            "Get Single Event",
            "GET",
            f"api/events/{event_id}",
            200,
            description=f"Get details for event ID: {event_id}"
        )
        if success:
            print(f"   Event: {response.get('title')}")
        return success

    def test_get_nonexistent_event(self):
        """Test GET /api/events/{nonexistent_id}"""
        fake_id = str(uuid.uuid4())
        return self.run_test(
            "Get Nonexistent Event",
            "GET",
            f"api/events/{fake_id}",
            404,
            description="Try to get event that doesn't exist"
        )

    def test_forgot_password(self):
        """Test POST /api/auth/forgot-password"""
        forgot_data = {
            "email": self.test_attendee["email"]
        }
        return self.run_test(
            "Forgot Password",
            "POST",
            "api/auth/forgot-password",
            200,
            data=forgot_data,
            description="Test forgot password functionality"
        )

    def test_forgot_password_nonexistent_email(self):
        """Test POST /api/auth/forgot-password with nonexistent email"""
        forgot_data = {
            "email": "nonexistent@test.com"
        }
        return self.run_test(
            "Forgot Password (Nonexistent Email)",
            "POST",
            "api/auth/forgot-password",
            200,  # Should still return 200 for security
            data=forgot_data,
            description="Test forgot password with nonexistent email"
        )

    def test_mark_interested(self):
        """Test POST /api/events/{event_id}/interest"""
        if not self.created_events or not self.attendee_token:
            print("❌ Skipped - No events or attendee token available")
            return False
        
        event_id = self.created_events[0]
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.attendee_token}'
        }
        
        success, response = self.run_test(
            "Mark as Interested",
            "POST",
            f"api/events/{event_id}/interest",
            200,
            data={},
            headers=headers,
            description="Mark attendee as interested in an event"
        )
        return success

    def test_remove_interest(self):
        """Test DELETE /api/events/{event_id}/interest"""
        if not self.created_events or not self.attendee_token:
            print("❌ Skipped - No events or attendee token available")
            return False
        
        event_id = self.created_events[0]
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.attendee_token}'
        }
        
        success, response = self.run_test(
            "Remove Interest",
            "DELETE",
            f"api/events/{event_id}/interest",
            200,
            headers=headers,
            description="Remove interest from an event"
        )
        return success

    def test_check_interest(self):
        """Test GET /api/events/{event_id}/interest/check"""
        if not self.created_events or not self.attendee_token:
            print("❌ Skipped - No events or attendee token available")
            return False
        
        event_id = self.created_events[0]
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.attendee_token}'
        }
        
        success, response = self.run_test(
            "Check Interest Status",
            "GET",
            f"api/events/{event_id}/interest/check",
            200,
            headers=headers,
            description="Check if user is interested in an event"
        )
        return success

    def test_get_event_stats(self):
        """Test GET /api/events/{event_id}/stats"""
        if not self.created_events:
            print("❌ Skipped - No events created to test")
            return False
        
        event_id = self.created_events[0]
        success, response = self.run_test(
            "Get Event Stats",
            "GET",
            f"api/events/{event_id}/stats",
            200,
            description="Get event statistics for social proof"
        )
        if success:
            print(f"   Stats: {response}")
        return success

    def test_create_event_post(self):
        """Test POST /api/events/{event_id}/post"""
        if not self.created_events or not self.organizer_token:
            print("❌ Skipped - No events or organizer token available")
            return False
        
        event_id = self.created_events[0]
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.organizer_token}'
        }
        
        post_data = {
            "event_id": event_id,
            "title": "Test Event Update",
            "content": "This is a test update for the event",
            "send_to_interested": True,
            "send_to_ticket_holders": True
        }
        
        success, response = self.run_test(
            "Create Event Post",
            "POST",
            f"api/events/{event_id}/post",
            200,
            data=post_data,
            headers=headers,
            description="Create an event post/update"
        )
        if success:
            print(f"   Post sent to {response.get('sent_count', 0)} users")
        return success

    def test_get_event_posts(self):
        """Test GET /api/events/{event_id}/posts"""
        if not self.created_events:
            print("❌ Skipped - No events created to test")
            return False
        
        event_id = self.created_events[0]
        success, response = self.run_test(
            "Get Event Posts",
            "GET",
            f"api/events/{event_id}/posts",
            200,
            description="Get all posts for an event"
        )
        if success and 'posts' in response:
            print(f"   Found {len(response['posts'])} posts")
        return success

    def test_cancel_event(self):
        """Test POST /api/events/{event_id}/cancel"""
        if not self.created_events or not self.organizer_token:
            print("❌ Skipped - No events or organizer token available")
            return False
        
        # Create a separate event for cancellation to avoid affecting other tests
        event_data = {
            "title": f"Test Event for Cancellation {datetime.now().strftime('%H%M%S')}",
            "description": "This event will be cancelled for testing",
            "date": (datetime.now() + timedelta(days=7)).strftime('%Y-%m-%dT%H:%M:%S'),
            "location": "Test Location",
            "location_type": "physical",
            "capacity": 50,
            "price": 10.00
        }
        
        headers = {
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {self.organizer_token}'
        }
        
        # First create the event
        create_success, create_response = self.run_test(
            "Create Event for Cancellation",
            "POST",
            "api/events",
            200,
            data=event_data,
            headers=headers,
            description="Create event that will be cancelled"
        )
        
        if not create_success or 'id' not in create_response:
            print("❌ Failed to create event for cancellation test")
            return False
        
        cancel_event_id = create_response['id']
        
        # Now cancel it
        cancel_data = {
            "reason": "Testing event cancellation functionality"
        }
        
        success, response = self.run_test(
            "Cancel Event",
            "POST",
            f"api/events/{cancel_event_id}/cancel",
            200,
            data=cancel_data,
            headers=headers,
            description="Cancel an event and process refunds"
        )
        if success:
            print(f"   Refunds processed: {response.get('refunds_successful', 0)}")
        return success

    def test_image_upload_unauthorized(self):
        """Test POST /api/upload/image without organizer auth"""
        # This test simulates uploading without proper authentication
        return self.run_test(
            "Image Upload (Unauthorized)",
            "POST",
            "api/upload/image",
            401,
            description="Try to upload image without organizer authentication"
        )

    def test_attendee_role_specific_login(self):
        """Test POST /api/auth/login with role-specific validation"""
        login_data = {
            "email": self.test_attendee["email"],
            "password": self.test_attendee["password"],
            "role": "attendee"
        }
        success, response = self.run_test(
            "Attendee Role-Specific Login",
            "POST",
            "api/auth/login", 
            200,
            data=login_data,
            description="Login with attendee role validation"
        )
        return success

    def test_organizer_role_specific_login(self):
        """Test POST /api/auth/login with role-specific validation"""
        login_data = {
            "email": self.test_organizer["email"],
            "password": self.test_organizer["password"],
            "role": "organizer"
        }
        success, response = self.run_test(
            "Organizer Role-Specific Login",
            "POST",
            "api/auth/login",
            200,
            data=login_data,
            description="Login with organizer role validation"
        )
        return success

    def test_wrong_role_login(self):
        """Test POST /api/auth/login with wrong role"""
        login_data = {
            "email": self.test_attendee["email"],
            "password": self.test_attendee["password"],
            "role": "organizer"  # Wrong role
        }
        return self.run_test(
            "Wrong Role Login (Should Fail)",
            "POST",
            "api/auth/login",
            401,
            data=login_data,
            description="Try to login attendee as organizer"
        )

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting Nectar Event Platform API Tests")
        print(f"Testing API at: {self.base_url}")
        print("=" * 60)

        # Basic API tests
        print("\n📡 Basic API Connectivity Tests")
        self.test_root_endpoint()
        self.test_health_endpoint()

        # Authentication tests
        print("\n🔐 Authentication Tests")
        self.test_attendee_registration()
        self.test_organizer_registration()
        self.test_attendee_login()
        self.test_organizer_login()
        self.test_invalid_login()

        # New role-specific authentication tests
        print("\n🔐 Role-Specific Authentication Tests")
        self.test_attendee_role_specific_login()
        self.test_organizer_role_specific_login()
        self.test_wrong_role_login()

        # Password reset tests
        print("\n🔑 Password Reset Tests")
        self.test_forgot_password()
        self.test_forgot_password_nonexistent_email()

        # Protected endpoint tests
        print("\n👤 User Profile Tests")
        self.test_get_attendee_profile()
        self.test_get_organizer_profile()
        self.test_unauthorized_access()

        # Event management tests
        print("\n🎫 Event Management Tests")
        self.test_list_events_public()
        self.test_create_event_as_organizer()
        self.test_create_event_as_attendee()
        self.test_create_event_unauthorized()
        self.test_get_single_event()
        self.test_get_nonexistent_event()

        # Event stats and interaction tests
        print("\n📊 Event Stats & Interaction Tests")
        self.test_get_event_stats()
        self.test_mark_interested()
        self.test_check_interest()
        self.test_remove_interest()

        # Event posts and communication tests
        print("\n📢 Event Posts & Communication Tests")
        self.test_create_event_post()
        self.test_get_event_posts()

        # Event cancellation tests (run after other event tests)
        print("\n❌ Event Cancellation Tests")
        self.test_cancel_event()

        # Upload tests
        print("\n📷 Upload Tests")
        self.test_image_upload_unauthorized()

        # Print results
        print("\n" + "=" * 60)
        print(f"📊 Test Results:")
        print(f"✅ Tests passed: {self.tests_passed}/{self.tests_run}")
        print(f"❌ Tests failed: {self.tests_run - self.tests_passed}/{self.tests_run}")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("❌ Some tests failed!")
            return 1

def main():
    tester = NectarAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())