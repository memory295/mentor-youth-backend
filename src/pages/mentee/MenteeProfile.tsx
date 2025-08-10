import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { Pencil, User, Book, Calendar, GraduationCap, Star } from "lucide-react";
import axios from 'axios';
import { useAuth } from '@/contexts/AuthContext';

// Updated schema to match database fields
const profileSchema = z.object({
  fullName: z.string().min(2, { message: "Full name must be at least 2 characters." }),
  email: z.string().email({ message: "Please enter a valid email address." }),
  bio: z.string().optional(),
  current_education: z.string().min(2, { message: "Current education information is required." }),
  graduation_year: z.coerce.number()
    .min(2000, { message: "Please enter a valid graduation year from 2000 onwards." })
    .max(2100, { message: "Please enter a valid graduation year before 2100." }),
  interests: z.string().min(2, { message: "Please enter at least one area of interest." }),
  goals: z.string().min(10, { message: "Career goals must be at least 10 characters." }),
  preferred_communication: z.string().min(2, { message: "Please select a preferred communication method." }),
  availability: z.string().min(2, { message: "Please specify your availability." }),
  timezone: z.string().optional(),
  linkedin_url: z.string().optional(),
  github_url: z.string().optional(),
  portfolio_url: z.string().optional(),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

const MenteeProfile = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [profilePicture, setProfilePicture] = useState<string | undefined>(undefined);
  const [isUploading, setIsUploading] = useState(false);
  const { user } = useAuth();
  
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      // For demonstration, just show the local preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePicture(reader.result as string);
        setIsUploading(false);
      };
      reader.readAsDataURL(file);
      // TODO: Upload logic to server goes here
    } catch (error) {
      setIsUploading(false);
      toast.error("Failed to upload profile picture");
    }
  };

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: '',
      email: '',
      bio: '',
      current_education: '',
      graduation_year: 2025,
      interests: '',
      goals: '',
      preferred_communication: '',
      availability: '',
      timezone: '',
      linkedin_url: '',
      github_url: '',
      portfolio_url: '',
    }
  });

  // Fetch mentee profile data
  useEffect(() => {
  const fetchProfile = async () => {
    console.log("Starting profile fetch"); // [1]
    try {
      console.log("User ID:", user?.id); // [2] Verify user exists
      const response = await axios.get(`/api/mentees/${user?.id}`);
      console.log("API Response:", response); // [3]
      
      const profileData = response.data.data;
      console.log("Profile Data:", profileData); // [4]
      
      form.reset({
        /* your reset logic */
      });
    } catch (error) {
      console.error("Fetch error:", error);
      toast.error("Failed to load profile data");
    } finally {
      setIsLoading(false);
      console.log("Loading complete"); // [5]
    }
  };

  if (user?.id) {
    fetchProfile();
  } else {
    console.log("No user ID available"); // [6]
  }
}, [user?.id, form]);
  const onSubmit = async (data: ProfileFormValues) => {
    try {
      // Prepare the data to match the database schema
      const updateData = {
        full_name: data.fullName,
        current_education: data.current_education,
        graduation_year: data.graduation_year,
        interests: data.interests,
        goals: data.goals,
        preferred_communication: data.preferred_communication,
        availability: data.availability,
        timezone: data.timezone,
        linkedin_url: data.linkedin_url,
        github_url: data.github_url,
        portfolio_url: data.portfolio_url,
        bio: data.bio,
      };

      await axios.put(`/api/mentees/${user.id}/profile`, updateData);
      toast.success("Profile updated successfully!");
      setIsEditing(false);
    } catch (error) {
      toast.error("Failed to update profile");
      console.error("Error updating profile:", error);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout role="mentee">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="mentee">
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">My Profile</h1>
            <p className="text-muted-foreground">Manage your profile information and preferences</p>
          </div>
          <Button 
            variant={isEditing ? "outline" : "default"} 
            onClick={() => setIsEditing(!isEditing)}
          >
            {isEditing ? "Cancel Editing" : (
              <>
                <Pencil className="w-4 h-4 mr-2" /> Edit Profile
              </>
            )}
          </Button>
        </div>

        <Tabs defaultValue="personal">
          <TabsList className="mb-6">
            <TabsTrigger value="personal">Personal Information</TabsTrigger>
            <TabsTrigger value="education">Education & Goals</TabsTrigger>
            <TabsTrigger value="communication">Communication</TabsTrigger>
          </TabsList>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)}>
              <TabsContent value="personal" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Personal Information</CardTitle>
                    <CardDescription>Update your personal details and bio</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center gap-6">
                      <Avatar className="h-24 w-24">
                        <AvatarImage src={profilePicture || user?.profile_picture || "/placeholder.svg"} />
                        <AvatarFallback className="text-lg">
                          {form.getValues('fullName')?.split(' ').map(n => n[0]).join('')}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <input
                          type="file"
                          id="profile-picture-upload"
                          accept="image/*"
                          onChange={handleFileUpload}
                          className="hidden"
                          disabled={!isEditing || isUploading}
                        />
                        <Label htmlFor="profile-picture-upload">
                          <Button 
                            variant="outline" 
                            asChild
                            disabled={!isEditing || isUploading}
                            className="mb-2"
                          >
                            <div>
                              <User className="w-4 h-4 mr-2" /> 
                              {isUploading ? "Uploading..." : "Change Photo"}
                            </div>
                          </Button>
                        </Label>
                        <p className="text-sm text-muted-foreground">
                          Upload a new profile photo (JPG or PNG, max 2MB)
                        </p>
                      </div>
                    </div>

                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Full Name</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />


                    <FormField
                      control={form.control}
                      name="bio"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Bio</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field} 
                              disabled={!isEditing}
                              placeholder="Tell us a bit about yourself..."
                              className="min-h-[120px]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="education" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Education & Career Goals</CardTitle>
                    <CardDescription>Update your education information and career goals</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="current_education"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Current Education</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="graduation_year"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Expected Graduation Year</FormLabel>
                          <FormControl>
                            <Input 
                              {...field} 
                              type="number" 
                              disabled={!isEditing} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="interests"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Areas of Interest (comma separated)</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="goals"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Career Goals</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field} 
                              disabled={!isEditing}
                              placeholder="Describe your short-term and long-term career goals..."
                              className="min-h-[120px]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="communication" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Communication Preferences</CardTitle>
                    <CardDescription>Set your preferred communication methods and availability</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="preferred_communication"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Preferred Communication Method</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="availability"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Availability</FormLabel>
                          <FormControl>
                            <Textarea 
                              {...field} 
                              disabled={!isEditing}
                              placeholder="When are you available for mentoring sessions?"
                              className="min-h-[100px]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="timezone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Timezone</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="linkedin_url"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>LinkedIn Profile (Optional)</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="github_url"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>GitHub Profile (Optional)</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="portfolio_url"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Portfolio Website (Optional)</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

               {isEditing && (
                <div className="flex justify-end mt-6">
                  <Button type="submit">Save Changes</Button>
                </div>
              )}
            </form>
          </Form>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default MenteeProfile;