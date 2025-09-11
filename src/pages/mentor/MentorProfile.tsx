import { useEffect, useRef, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Pencil, User, Loader2, RefreshCcw, ShieldCheck, ShieldAlert } from "lucide-react";
import api from '@/services/api';

const mentorProfileSchema = z.object({
  full_name: z.string().min(2, { message: "Full name must be at least 2 characters." }),
  company: z.string().min(2, { message: "Company name is required." }),
  bio: z.string().min(10, { message: "Bio should be at least 10 characters." }),
  years_of_experience: z.coerce.number().min(0, { message: "Years of experience must be a positive number." }),
  skills: z.string().min(2, { message: "Please enter at least one skill." }),
  field_of_expertise: z.string().min(2, { message: "Please specify your expertise areas." }),
  availability: z.string().min(2, { message: "Please specify your availability." }),
  linkedin_url: z.string().optional(),
  github_url: z.string().optional(),
  profile_picture_url: z.string().optional(),
});

type MentorProfileFormValues = z.infer<typeof mentorProfileSchema>;

const MentorProfile = () => {
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [approvalStatus, setApprovalStatus] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const pollingRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const form = useForm<MentorProfileFormValues>({
    resolver: zodResolver(mentorProfileSchema),
    defaultValues: {
      full_name: "",
      company: "",
      bio: "",
      years_of_experience: 0,
      skills: "",
      field_of_expertise: "",
      availability: "",
      linkedin_url: "",
      github_url: "",
      profile_picture_url: ""
    }
  });

  // Fetch profile
  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        const { data } = await api.get('/mentors/profile/me');
        if (data?.success && data.data) {
          const p = data.data;
          setApprovalStatus(p.approval_status || null);
          form.reset({
            full_name: p.full_name || '',
            company: p.company || '',
            bio: p.bio || '',
            years_of_experience: p.years_of_experience || 0,
            skills: Array.isArray(p.skills) ? p.skills.join(', ') : (typeof p.skills === 'string' ? p.skills.replace(/^[\[\"]|[\]\"]$/g,'') : ''),
            field_of_expertise: Array.isArray(p.field_of_expertise) ? p.field_of_expertise.join(', ') : (p.field_of_expertise || ''),
            availability: p.availability || '',
            linkedin_url: p.linkedin_url || '',
            github_url: p.github_url || '',
            profile_picture_url: (() => {
              const apiBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
              const origin = apiBase.replace(/\/api$/, '');
              if (p.full_url && typeof p.full_url === 'string') return p.full_url; // if backend ever sends it on GET later
              if (!p.profile_picture_url) return '';
              if (p.profile_picture_url.startsWith('http')) return p.profile_picture_url;
              const rel = p.profile_picture_url.replace(/^\/?/, '');
              return `${origin}/${rel}`;
            })()
          });
        }
      } catch (err: any) {
        console.error('Load mentor profile failed', err);
        toast.error(err.response?.data?.error || 'Failed to load profile');
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const onSubmit = async (data: MentorProfileFormValues) => {
    try {
      setSaving(true);
      const payload = {
        ...data,
        // Normalize arrays to comma separated strings if user typed JSON-like
        skills: data.skills,
        field_of_expertise: data.field_of_expertise,
      };
      const res = await api.put('/mentors/profile/me', payload);
      if (res.data?.success) {
  toast.success('Profile updated successfully');
  setApprovalStatus(res.data.data?.approval_status || approvalStatus);
        setIsEditing(false);
      } else {
        toast.error(res.data?.error || 'Update failed');
      }
    } catch (err: any) {
      console.error('Save mentor profile failed', err);
      toast.error(err.response?.data?.error || 'Failed to save profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePictureClick = () => {
    if (!isEditing) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      toast.error('Only image files allowed');
      return;
    }
    const formData = new FormData();
    formData.append('picture', file);
    // Debug: log FormData keys (cannot directly inspect values easily)
    console.log('[Upload Debug] preparing to send file', {
      name: file.name,
      size: file.size,
      type: file.type
    });
    try {
      setSaving(true);
  const res = await api.post('/mentors/profile/me/picture', formData); // let axios set headers
  const url = res.data?.data?.full_url || res.data?.data?.profile_picture_url;
      console.log('[Upload Debug] server response', res.data);
      if (url) {
        const apiBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');
        const origin = apiBase.replace(/\/api$/, '');
        const normalized = url.startsWith('http') ? url : `${origin}/${url.replace(/^\/?/, '')}`;
        form.setValue('profile_picture_url', normalized);
        toast.success('Profile picture updated');
      }
    } catch (err: any) {
      console.error('Upload picture failed', err);
  toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!confirm('This will delete your mentor profile (not your account). Continue?')) return;
    try {
      setSaving(true);
      await api.delete('/mentors/profile/me');
      toast.success('Profile reset. You can now enter new details.');
      setApprovalStatus(null);
      form.reset({
        full_name: '', company: '', bio: '', years_of_experience: 0,
        skills: '', field_of_expertise: '', availability: '', linkedin_url: '', github_url: '', profile_picture_url: ''
      });
      setIsEditing(true);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to reset profile');
    } finally {
      setSaving(false);
    }
  };

  // Polling for approval status if pending or rejected (stop when approved or null)
  useEffect(() => {
    if (approvalStatus && approvalStatus !== 'approved') {
      const poll = async () => {
        try {
          const res = await api.get('/mentors/profile/me/status');
          const newStatus = res.data?.data?.approval_status;
          if (newStatus && newStatus !== approvalStatus) {
            setApprovalStatus(newStatus);
            toast.success(`Status changed to ${newStatus}`);
            if (newStatus === 'approved' && pollingRef.current) {
              clearInterval(pollingRef.current);
              pollingRef.current = null;
            }
          }
        } catch (err) {
          // Silent fail to avoid noise
        }
      };
      // Initial quick check then interval
      poll();
      pollingRef.current = window.setInterval(poll, 10000); // 10s
      return () => {
        if (pollingRef.current) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
        }
      };
    }
    // Cleanup if status becomes approved or null
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, [approvalStatus]);

  const refreshStatus = async () => {
    try {
      setStatusLoading(true);
      const res = await api.get('/mentors/profile/me/status');
      const newStatus = res.data?.data?.approval_status;
      if (newStatus && newStatus !== approvalStatus) {
        setApprovalStatus(newStatus);
        toast.success(`Status changed to ${newStatus}`);
      } else {
        toast.info('No change in status');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to refresh status');
    } finally {
      setStatusLoading(false);
    }
  };

  return (
    <DashboardLayout role="mentor">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-bold">My Profile</h1>
              {approvalStatus && (
                <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium border ${approvalStatus === 'approved' ? 'bg-green-50 text-green-700 border-green-300' : approvalStatus === 'rejected' ? 'bg-red-50 text-red-700 border-red-300' : 'bg-amber-50 text-amber-700 border-amber-300'}`}>
                  {approvalStatus === 'approved' && <ShieldCheck className="w-3 h-3 mr-1"/>}
                  {approvalStatus === 'rejected' && <ShieldAlert className="w-3 h-3 mr-1"/>}
                  {approvalStatus}
                </span>
              )}
            </div>
            <p className="text-muted-foreground">Manage your mentor profile and preferences</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="destructive"
              disabled={saving}
              onClick={handleReset}
              type="button"
            >
              <RefreshCcw className="w-4 h-4 mr-2" /> Reset
            </Button>
            <Button
              variant={isEditing ? "outline" : "default"}
              onClick={() => setIsEditing(!isEditing)}
              type="button"
            >
              {isEditing ? "Cancel Editing" : (
                <>
                  <Pencil className="w-4 h-4 mr-2" /> Edit Profile
                </>
              )}
            </Button>
          </div>
        </div>

        {loading && (
          <div className="flex items-center text-sm text-muted-foreground"><Loader2 className="h-4 w-4 mr-2 animate-spin"/> Loading profile...</div>
        )}

        {/* Approval banner */}
        {!loading && approvalStatus && approvalStatus !== 'approved' && (
          <div className={`rounded-md border p-4 flex items-start gap-3 text-sm ${approvalStatus === 'pending' ? 'bg-amber-50 border-amber-300 text-amber-800' : 'bg-red-50 border-red-300 text-red-700'}`}>
            <div className="pt-0.5">
              {approvalStatus === 'pending' ? 'Your profile is pending admin review. You can still edit details. This page will auto-refresh status.' : 'Your profile was rejected. Please update your information and resubmit; an admin will review again.'}
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Button type="button" variant="outline" size="sm" onClick={refreshStatus} disabled={statusLoading}>
                {statusLoading && <Loader2 className="w-3 h-3 mr-1 animate-spin"/>}
                Refresh Status
              </Button>
            </div>
          </div>
        )}

        <Tabs defaultValue="personal">
          <TabsList className="mb-6">
            <TabsTrigger value="personal">Personal Information</TabsTrigger>
            <TabsTrigger value="professional">Professional Details</TabsTrigger>
            <TabsTrigger value="mentorship">Mentorship Preferences</TabsTrigger>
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
                      <Avatar className="h-24 w-24 cursor-pointer" onClick={handlePictureClick}>
                        <AvatarImage src={form.watch("profile_picture_url") || undefined} />
                        <AvatarFallback className="text-lg">
                          {form.getValues("full_name")?.charAt(0) || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <input 
                          type="file" 
                          ref={fileInputRef}
                          className="hidden" 
                          accept="image/*"
                          onChange={handleFileChange}
                        />
                        <Button variant="outline" disabled={!isEditing || saving} className="mb-2" onClick={handlePictureClick} type="button">
                          {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin"/> : <User className="w-4 h-4 mr-2" />} Change Photo
                        </Button>
                        <p className="text-sm text-muted-foreground">
                          Upload a new profile photo (JPG or PNG, max 2MB)
                        </p>
                      </div>
                    </div>

                    <FormField
                      control={form.control}
                      name="full_name"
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
                          <FormLabel>Professional Bio</FormLabel>
                          <FormControl>
                            <Textarea
                              {...field}
                              disabled={!isEditing}
                              placeholder="Tell mentees about your background, expertise, and mentoring approach..."
                              className="min-h-[150px]"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="professional" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Professional Experience</CardTitle>
                    <CardDescription>Update your work experience and skills</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="company"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Company</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="years_of_experience"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Years of Experience</FormLabel>
                          <FormControl>
                            <Input {...field} type="number" disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="skills"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Skills (comma separated)</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="space-y-2">
                      <Label>Social Profiles</Label>
                      <div className="space-y-4">
                        <FormField
                          control={form.control}
                          name="linkedin_url"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>LinkedIn URL</FormLabel>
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
                              <FormLabel>GitHub URL</FormLabel>
                              <FormControl>
                                <Input {...field} disabled={!isEditing} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="mentorship" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Mentorship Preferences</CardTitle>
                    <CardDescription>Set your mentorship preferences and availability</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="field_of_expertise"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Expertise Areas</FormLabel>
                          <FormControl>
                            <Input {...field} disabled={!isEditing} />
                          </FormControl>
                          <FormMessage />
                          <p className="text-sm text-muted-foreground">
                            Specific areas where you can provide mentorship (comma-separated)
                          </p>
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
                  </CardContent>
                </Card>
              </TabsContent>

              {isEditing && (
                <div className="flex justify-end mt-6">
                  <Button type="submit" disabled={saving}>
                    {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin"/>}
                    Save Changes
                  </Button>
                </div>
              )}
            </form>
          </Form>
        </Tabs>
      </div>
    </DashboardLayout>
  );
};

export default MentorProfile;
