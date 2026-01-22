#!/bin/bash

# Script to migrate controllers, services, and routes to module structure

# Define the modules to migrate
MODULES=(
  "branch"
  "category"
  "chart"
  "device"
  "fileUpload"
  "financing"
  "inventory"
  "license"
  "notification"
  "payment"
  "paymentMethod"
  "paymentOwnerData"
  "paymentOwnerField"
  "paymentReference"
  "purchase"
  "registeredDevice"
  "role"
  "store"
  "subCategory"
  "tenantConfig"
  "tenant"
  "termsAndConditions"
  "upload"
  "user"
  "userDevice"
  "verification"
  "webhook"
  "exchangeRate"
)

BASE_DIR="/home/lionel/personal/quota/ivoo-be/src"

# Function to convert service calls from instance to static
convert_service_calls() {
  local file="$1"
  local module="$2"
  
  # Convert service instantiation and calls to static calls
  sed -i "s/const ${module}Service = new ${module^}Service();//g" "$file"
  sed -i "s/${module}Service\./${module^}Service\./g" "$file"
  sed -i "s/await ${module}Service\./await ${module^}Service\./g" "$file"
}

# Function to update imports in controller files
update_controller_imports() {
  local file="$1"
  local module="$2"
  
  # Update service import to relative path
  sed -i "s|from \"../services/${module^}Service\"|from \"./${module}.service\"|g" "$file"
  sed -i "s|from \"../services/${module}Service\"|from \"./${module}.service\"|g" "$file"
}

# Function to update imports in service files
update_service_imports() {
  local file="$1"
  
  # Update imports to use path aliases
  sed -i 's|from "../models/|from "@models/|g' "$file"
  sed -i 's|from "../requests/|from "@requests/|g' "$file"
  sed -i 's|from "../response/|from "@response/|g' "$file"
  sed -i 's|from "../lib/|from "@lib/|g' "$file"
  sed -i 's|from "../utils/|from "@utils/|g' "$file"
  sed -i 's|from "../constants/|from "@constants/|g' "$file"
  sed -i 's|from "../types/|from "@types/|g' "$file"
}

# Function to update imports in route files
update_route_imports() {
  local file="$1"
  local module="$2"
  
  # Update controller import to relative path
  sed -i "s|from \"../controllers/${module^}Controller\"|from \"./${module}.controller\"|g" "$file"
  sed -i "s|from '../controllers/${module^}Controller'|from './${module}.controller'|g" "$file"
  
  # Update middleware imports to use path aliases
  sed -i 's|from "../middleware/|from "@middleware/|g' "$file"
  sed -i "s|from '../middleware/|from '@middleware/|g" "$file"
}

# Function to make service methods static
make_service_static() {
  local file="$1"
  
  # Convert instance methods to static methods
  sed -i 's/async \([a-zA-Z][a-zA-Z0-9]*\)(/static async \1(/g' "$file"
}

for module in "${MODULES[@]}"; do
  echo "Processing module: $module"
  
  # Create module directory
  mkdir -p "$BASE_DIR/modules/$module"
  
  # Find corresponding controller file (case insensitive)
  controller_file=""
  for file in "$BASE_DIR/controllers/"*.ts; do
    filename=$(basename "$file" .ts)
    if [[ "$filename" =~ ^${module}Controller$ ]] || [[ "$filename" =~ ^${module^}Controller$ ]]; then
      controller_file="$file"
      break
    fi
  done
  
  # Find corresponding service file
  service_file=""
  for file in "$BASE_DIR/services/"*.ts; do
    filename=$(basename "$file" .ts)
    if [[ "$filename" =~ ^${module}Service$ ]] || [[ "$filename" =~ ^${module^}Service$ ]]; then
      service_file="$file"
      break
    fi
  done
  
  # Find corresponding route file
  route_file=""
  for file in "$BASE_DIR/routes/"*.ts; do
    filename=$(basename "$file" .ts)
    if [[ "$filename" =~ ^${module}.route$ ]] || [[ "$filename" =~ ^${module^}.route$ ]]; then
      route_file="$file"
      break
    fi
  done
  
  echo "  Controller: $controller_file"
  echo "  Service: $service_file"
  echo "  Route: $route_file"
  
  # Migrate files if they exist
  if [[ -f "$controller_file" ]]; then
    echo "  Migrating controller..."
    cp "$controller_file" "$BASE_DIR/modules/$module/${module}.controller.ts"
    update_controller_imports "$BASE_DIR/modules/$module/${module}.controller.ts" "$module"
    convert_service_calls "$BASE_DIR/modules/$module/${module}.controller.ts" "$module"
  fi
  
  if [[ -f "$service_file" ]]; then
    echo "  Migrating service..."
    cp "$service_file" "$BASE_DIR/modules/$module/${module}.service.ts"
    update_service_imports "$BASE_DIR/modules/$module/${module}.service.ts"
    make_service_static "$BASE_DIR/modules/$module/${module}.service.ts"
  fi
  
  if [[ -f "$route_file" ]]; then
    echo "  Migrating routes..."
    cp "$route_file" "$BASE_DIR/modules/$module/${module}.routes.ts"
    update_route_imports "$BASE_DIR/modules/$module/${module}.routes.ts" "$module"
  fi
  
  # Create index.ts file
  echo "  Creating index.ts..."
  cat > "$BASE_DIR/modules/$module/index.ts" << EOF
export { default as ${module}Routes } from './${module}.routes';
export { ${module^}Controller } from './${module}.controller';
export { ${module^}Service } from './${module}.service';
EOF
  
  echo "  ✅ Module $module migrated successfully"
  echo "  ---"
done

echo ""
echo "🎉 Migration completed!"
echo ""
echo "Next steps:"
echo "1. Update src/routes/index.ts to use the new module imports"
echo "2. Test the application"
echo "3. Remove old controller, service, and route files if everything works"