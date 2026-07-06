from django.core.management.base import BaseCommand
from core.models import Solution


class Command(BaseCommand):
    help = 'Seed the database with default solutions'

    def handle(self, *args, **kwargs):
        solutions = [
            {'name': 'IT Infra Services', 'description': 'Infrastructure setup and management services'},
            {'name': 'IT Software Services', 'description': 'Custom software development and solutions'},
            {'name': 'Outsourcing', 'description': 'IT outsourcing and staff augmentation'},
            {'name': 'AMS', 'description': 'Application Management Services'},
            {'name': 'HR & Staffing', 'description': 'Human resources and staffing solutions'},
            {'name': 'Training', 'description': 'Technical training and skill development programs'},
        ]

        for solution_data in solutions:
            solution, created = Solution.objects.get_or_create(
                name=solution_data['name'],
                defaults={'description': solution_data['description']}
            )
            if created:
                self.stdout.write(self.style.SUCCESS(f'Created solution: {solution.name}'))
            else:
                self.stdout.write(self.style.WARNING(f'Solution already exists: {solution.name}'))

        self.stdout.write(self.style.SUCCESS('\nSuccessfully seeded solutions!'))
