from celery import shared_task
from django.utils import timezone
import time
import uuid

@shared_task
def sync_order_with_erp(order_id):
    """
    Mock background task that simulates an asynchronous integration with an external ERP system.
    """
    from .models import Order # import here to prevent circular imports
    
    try:
        order = Order.objects.get(id=order_id)
        
        # Simulate network latency of the ERP connection
        time.sleep(2)
        
        # Simulate an ERP returning a new Sales Order ID
        sale_order_id = f"SO-{str(uuid.uuid4())[:8].upper()}"
        
        # Update the Order record with the success
        order.erp_sync_status = 'SYNCED'
        order.erp_sale_order_id = sale_order_id
        order.status = 'PROCESSING'
        order.save()
        
        print(f"Successfully synced Order {order_id} to ERP. ERP ID: {sale_order_id}")
        return {'status': 'success', 'erp_id': sale_order_id}
        
    except Order.DoesNotExist:
        print(f"Failed to sync: Order {order_id} not found.")
        return {'status': 'error', 'message': 'Order not found'}
    except Exception as e:
        if 'order' in locals() and order:
             order.erp_sync_status = 'ERROR'
             order.save()
        print(f"Failed to sync due to ERP exception: {str(e)}")
        return {'status': 'error', 'message': str(e)}

@shared_task
def process_incoming_website_lead(lead_data):
    """
    Mock background task that processes an incoming webhook from the public marketing website.
    """
    from .models import Lead, Company
    
    time.sleep(1) # simulate parsing/enrichment delay
    
    # Simple logic to find or create company, then lead
    company_name = lead_data.get('company_name', 'Unknown Web Company')
    company, _ = Company.objects.get_or_create(name=company_name)
    
    lead = Lead.objects.create(
        company=company,
        contact_name=lead_data.get('contact_name', 'Web Lead'),
        email=lead_data.get('email', ''),
        source='WEBSITE'
    )
    
    print(f"Processed new website lead: {lead.id} ({lead.contact_name})")
    return {'status': 'success', 'lead_id': lead.id}
