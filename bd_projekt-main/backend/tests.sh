#!/bin/bash

# if [ "$PRODUCTION" == 0 ];
# then
#   pip install -r requirements-dev.txt
# fi

echo ""
echo "====================  Performing tests using coverage  ===================="
echo ""
if coverage run manage.py test ; then
  coverage report
else
  exit 1
fi
