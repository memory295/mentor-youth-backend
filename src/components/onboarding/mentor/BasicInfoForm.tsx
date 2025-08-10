import { FC } from 'react';
import { UseFormReturn } from 'react-hook-form';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { OnboardingFormValues } from './types';

interface BasicInfoFormProps {
  form: UseFormReturn<OnboardingFormValues>;
  onSubmit: (values: Partial<OnboardingFormValues>) => void;
}

const BasicInfoForm: FC<BasicInfoFormProps> = ({ form, onSubmit }) => {
  // Add this to debug form state
  console.log('Form errors:', form.formState.errors);
  console.log('Is form valid?', form.formState.isValid);
  console.log('Current values:', form.watch());

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        <FormField
          control={form.control}
          name="fullName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Full Name</FormLabel>
              <FormControl>
                <Input 
                  placeholder="Jane Doe" 
                  {...field} 
                  value={field.value || ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="jobTitle"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Job Title</FormLabel>
              <FormControl>
                <Input 
                  placeholder="Senior Software Engineer" 
                  {...field} 
                  value={field.value || ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="company"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Company</FormLabel>
              <FormControl>
                <Input 
                  placeholder="Tech Company Inc." 
                  {...field} 
                  value={field.value || ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex justify-end">
          <Button 
            type="submit"
            disabled={!form.formState.isValid}
          >
            Next: Expertise
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default BasicInfoForm;