import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import api from '@/services/api';
import { toast } from 'sonner';

type Job = {
  id: number;
  title: string;
  company: string;
  industry?: string | null;
  description: string;
  type: 'internship'|'graduate_program'|'full_time'|'part_time';
  location: string;
  required_skills?: string[] | null;
  application_method: string;
  posted_by: number;
  status: 'open'|'closed';
  created_at: string;
};

export default function JobDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [useProfile, setUseProfile] = useState(true);
  const [cvText, setCvText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [draftInstruction, setDraftInstruction] = useState('Draft 3 bullet points summarizing my most relevant project experience for this role.');
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftText, setDraftText] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await api.get(`/jobs/${id}`);
        const data: Job = res.data?.data || res.data;
        setJob(data);
      } catch (err: any) {
        console.error('Failed to load job', err);
        setError(err.response?.data?.message || 'Failed to load job');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  const role = (user?.role === 'admin' || user?.role === 'mentor' || user?.role === 'mentee') ? user.role : 'mentee';

  return (
    <DashboardLayout role={role as 'admin' | 'mentor' | 'mentee'}>
      <div className="space-y-6">
        {loading && <div>Loading...</div>}
        {error && <div className="text-red-600">{error}</div>}
        {job && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>{job.title} at {job.company}</span>
                <div className="flex gap-2">
                  <Badge>{job.type.replace('_',' ')}</Badge>
                  <Badge variant="secondary">{job.location}</Badge>
                  {job.status === 'closed' && <Badge variant="destructive">Closed</Badge>}
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {job.industry && <div className="text-sm text-muted-foreground">Industry: {job.industry}</div>}
              <div className="prose max-w-none whitespace-pre-wrap">{job.description}</div>
              {!!job.required_skills?.length && (
                <div className="flex gap-2 flex-wrap">
                  {job.required_skills.map((s, i) => (
                    <Badge key={i} variant="outline">{s}</Badge>
                  ))}
                </div>
              )}
              <div className="border-t pt-4">
                <h3 className="font-semibold mb-2">How to Apply</h3>
                <div className="bg-muted p-3 rounded-md text-sm">
                  {job.application_method}
                </div>
                <div className="pt-3 text-xs text-muted-foreground">Applications happen externally. Follow the instructions above.</div>
              </div>

              {/* AI CV Assistant */}
              <div className="border-t pt-6">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-semibold">AI CV Assistant</h3>
                  <div className="text-xs text-muted-foreground">Private to you • Uses your profile or pasted CV</div>
                </div>
                <div className="space-y-3">
                  <div className="flex items-center gap-4 text-sm flex-wrap">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="ai-source" checked={useProfile} onChange={() => setUseProfile(true)} />
                      <span>Use my profile</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="ai-source" checked={!useProfile} onChange={() => setUseProfile(false)} />
                      <span>Paste my CV text</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input type="radio" name="ai-source" checked={!!uploadFile && !useProfile && !cvText} onChange={() => { setUseProfile(false); setCvText(''); }} />
                      <span>Upload CV</span>
                    </label>
                  </div>

                  {!useProfile && !uploadFile && (
                    <Textarea
                      placeholder="Paste your CV or resume text here..."
                      value={cvText}
                      onChange={(e) => setCvText(e.target.value)}
                      rows={6}
                    />
                  )}

                  {!useProfile && (
                    <div className="flex items-center gap-3 text-sm">
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,.txt"
                        onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                      />
                      {uploadFile && (
                        <span className="text-xs text-muted-foreground">Selected: {uploadFile.name}</span>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2">
                    <Button
                      disabled={aiLoading}
                      onClick={async () => {
                        try {
                          setAiLoading(true);
                          setSuggestions([]);
                          const jobText = [job.title, job.company, job.location, job.industry || '', (job.required_skills||[]).join(', '), job.description].filter(Boolean).join('\n');

                          let res;
                          if (uploadFile) {
                            const form = new FormData();
                            form.append('jobDescription', jobText);
                            form.append('useProfile', String(useProfile));
                            form.append('cvFile', uploadFile);
                            if (cvText) form.append('cvText', cvText);
                            res = await api.post('/ai/cv-helper', form, { headers: { 'Content-Type': 'multipart/form-data' } });
                          } else {
                            const payload: any = { jobDescription: jobText, useProfile };
                            if (!useProfile) payload.cvText = cvText;
                            res = await api.post('/ai/cv-helper', payload);
                          }
                          const list: string[] = res.data?.data?.suggestions || res.data?.suggestions || [];
                          setSuggestions(list);
                          if (!list.length) toast.message('No specific tips returned. Try adding more detail.');
                        } catch (err: any) {
                          console.error('AI helper failed', err);
                          toast.error(err.response?.data?.message || 'Failed to get AI suggestions');
                        } finally {
                          setAiLoading(false);
                        }
                      }}
                    >
                      {aiLoading ? 'Analyzing…' : 'Get CV Tailoring Tips'}
                    </Button>
                  </div>

                  {!!suggestions.length && (
                    <div className="mt-2 rounded-md border p-3 bg-muted/50">
                      <div className="font-medium mb-2">CV Tailoring Tips</div>
                      <ul className="list-disc pl-5 space-y-1">
                        {suggestions.map((s, i) => (
                          <li key={i} className="text-sm whitespace-pre-wrap">{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Interactive: Draft/refine */}
                  <div className="mt-4 rounded-md border p-3">
                    <div className="font-medium mb-2">Refine and Draft</div>
                    <Textarea
                      placeholder="Tell the AI what to draft or refine (e.g., Draft 4 bullets highlighting my Python + teamwork for this role)"
                      value={draftInstruction}
                      onChange={(e) => setDraftInstruction(e.target.value)}
                      rows={3}
                    />
                    <div className="mt-2 flex gap-2">
                      <Button
                        variant="secondary"
                        disabled={draftLoading}
                        onClick={async () => {
                          try {
                            setDraftLoading(true);
                            setDraftText('');
                            const jobText = [job.title, job.company, job.location, job.industry || '', (job.required_skills||[]).join(', '), job.description].filter(Boolean).join('\n');
                            const res = await api.post('/ai/cv-draft', {
                              jobDescription: jobText,
                              cvText: useProfile ? undefined : (cvText || undefined),
                              instruction: draftInstruction,
                            });
                            const d: string = res.data?.data?.draft || res.data?.draft || '';
                            setDraftText(d);
                          } catch (err: any) {
                            console.error('AI draft failed', err);
                            toast.error(err.response?.data?.message || 'Failed to generate draft');
                          } finally {
                            setDraftLoading(false);
                          }
                        }}
                      >
                        {draftLoading ? 'Drafting…' : 'Generate Draft'}
                      </Button>
                      {draftText && (
                        <Button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(draftText);
                            toast.success('Draft copied to clipboard');
                          }}
                        >
                          Copy Draft
                        </Button>
                      )}
                    </div>
                    {draftText && (
                      <div className="mt-2 bg-muted/50 rounded p-3 text-sm whitespace-pre-wrap">{draftText}</div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
